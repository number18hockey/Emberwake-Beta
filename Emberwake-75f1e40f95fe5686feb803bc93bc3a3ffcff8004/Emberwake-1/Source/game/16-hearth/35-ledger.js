// ============================================================
//  THE HEARTH: the ledger. One window for all that the town is, in six tabs, and the dock along the foot of the
//  screen that opens it (and the war table, and the realm).
//    BUILD (B)          every kind of building: its price, what it needs and what it does. Choose one, then a lit plot
//                       for it: click the plot, or drag the building out of the ledger and let go over it
//    TOWN (T)           the stores and how each thing is made; the people and what each is doing (L)
//    ARMY (K)           the squads, their drill and the armoury; the soldiers, the beasts and the fallen
//    THE FORGE (F)      your own arms and tools, salves and fire pots, and the emberkin (with spells on, 28-witch.js
//                       HSPELL_ON, it is FORGE & MAGIC: once anything of witchcraft is found, the grimoire's five parts
//                       as well: spells, runes, brews, lore, bestiary. 34-grimoire.js)
//    UPGRADES (U)       what the council learns, in three trees (46-trees.js): the settlement, the warband, the forge
//                       and its craft; each column opens with a tier of the town
//    QUESTS (J)         what to do next, the town's next level and what is worth doing now; the deeds; the chronicle
//                       of all that has been said; the keys
//  A tab is a row of hLedTabs(): its name, its key, its picture, its parts (secs) and the function that draws it.
//  Anything that wants a page of it opens it with hLedger(tab, part). The window is UI.open 'town'.
//    hDockDraw     the dock: a button for each tab, the war table and the realm (on a phone: COMMAND, LEDGER, WAR
//                  TABLE and REALM, under the map)
//    hQuestTrack   the task at hand, at the top left of the screen
//    hPlace...     laying a building out: the lit plots it may stand on glow, and it stands where you let it go
//    hNeedDraw     what the price under the pointer would take out of each store, marked along the top bar
//    hLog          the chronicle: everything said in the town (hSay writes to it), newest first
// ============================================================
const HLED = { tab: 'build', sec: { town: 'stores', army: 'squads', forge: 'arms', upgrades: 'town', quests: 'now' }, tabs: null };
function hLedTabs() {
  return HLED.tabs || (HLED.tabs = [
    { id: 'build', n: 'BUILD', title: 'BUILD', key: hKeyLetter('build'), ic: HUI_IC.hammer, tip: 'every kind of building: its price, what it needs and what it does. choose one, then where it goes on the land', draw: hLedBuild },
    { id: 'town', n: 'TOWN', title: 'THE TOWN', key: hKeyLetter('town'), ic: HUI_IC.book, tip: 'what is in the stores and how each thing is made; your people, and what each is doing', secs: [['stores', 'STORES', HICON.wood], ['people', 'PEOPLE', HICON.folk], ['buildings', 'BUILDINGS', HUI_IC.hammer, () => Object.keys(HS.lots).length > 0], ['queue', 'GOING UP', HUI_IC.hammer, () => HS.queue.length > 0], ['finds', 'FINDS', HICON.relics, hSecFinds], ['legacy', 'LEGACY', HICON.ember, hSecLegacy]], draw: hLedTown },   // (FINDS: the rare things of the regions and what is made of them, 60-explore.js. LEGACY: the path, the realm's age, the ember, 62-endgame.js. BUILDINGS: each opens its card, 92-people.js. GOING UP: 91-builders.js)
    { id: 'army', n: 'ARMY', title: 'THE ARMY', key: hKeyLetter('army'), ic: HUI_IC.sword, tip: 'the squads, their drill and the armoury; the soldiers, the beasts and the fallen', secs: [['squads', 'SQUADS', HUI_IC.shield], ['soldiers', 'SOLDIERS', HUI_IC.sword], ['beasts', 'BEASTS', HUI_IC.heart, () => HS.beasts.length > 0 || !!hKindOn('kennel')], ['fallen', 'FALLEN', HUI_IC.skull, () => !!(HS.fallen && HS.fallen.length)]], draw: hLedArmy },
    { id: 'forge', n: 'FORGE', title: HFORGE_N, key: hKeyLetter('forge'), ic: HUI_IC.anvil, tip: 'your own arms and tools, salves and fire pots, and the emberkin the fire can wake, with all they can learn from the beasts' + (HSPELL_ON ? '; and once you have found any, your spells, runes, brews and lore, and the bestiary' : ''), get secs() { return hGrimAny() ? hLedMagicSecs() : hKinPartOn() ? [['arms', 'ARMS', HUI_IC.anvil], ['kin', 'EMBERKIN', HUI_IC.fire]] : null; }, draw: hLedForgeTab },   // (EMBERKIN: the fire's kin and their tree, from a campfire on. 46-kin-page.js)
    { id: 'upgrades', n: 'UPGRADES', title: 'UPGRADES', key: hKeyLetter('upgrades'), ic: HUI_IC.up, tip: 'what the council learns, in three trees: the settlement and its trades, the warband and its tactics, the forge and its craft. each column opens as the town grows: a hamlet, a village, and on', get secs() { return hTreeSecs(); }, draw: hLedTrees },   // (hBookCouncil, the old three lists, is kept)
    { id: 'quests', n: 'QUESTS', title: 'QUESTS', key: hKeyLetter('quests'), ic: HUI_IC.star, tip: 'what to do next and the fire\'s next level; what the town is, from a camp to a citadel, and the strongholds taken; the deeds; the chronicle of all that has happened, and its lines that matter most; the keys', secs: [['now', 'NOW', HUI_IC.star], ['tiers', 'TOWN', hTierIc(4), () => HS.fire >= 1], ['deeds', 'DEEDS', HUI_IC.crown, () => HS.fire >= 2 || Object.keys(HS.deeds).length > 0], ['log', 'CHRONICLE', HUI_IC.book], ['imp', 'IMPORTANT', HUI_IC.skull, () => !!(HS.imp && HS.imp.length)], ['keys', mobileDevice ? 'TOUCH' : 'KEYS', null]], draw: hLedQuests }
  ]);
}
const hLedTab = id => hLedTabs().find(q => q.id === id) || hLedTabs()[0];
// (U.6: less on the page. A part of a tab (a row of hLedTabs' secs with a fourth thing, a test) is offered once there is
// something in it, and the one that is open is always there; the tabs themselves are the dock's: 69-first-hour.js)
const hSecFinds = () => !!HS.mat && Object.keys(HREAG).some(hFindHeld);   // (8.4: once any find of the satchel has been held. 60-explore.js)
const hSecLegacy = () => HS.fire >= BALANCE_CONFIG.vocation.fire || !!hVocOf() || !!HS.ended || !!(HS.heir && (HS.heir.ember || HS.heir.gen));
const hLedSecs = T => T.secs ? T.secs.filter(q => !q[3] || q[3]() || HLED.sec[T.id] === q[0]) : null;
// (2.6: a page opens with no tooltip under the pointer left over from the world: one shows once the pointer has moved)
const hLedTipOk = () => !HLED.openAt || abs(mouse.x - HLED.openAt[0]) + abs(mouse.y - HLED.openAt[1]) >= 4 * VS.ui;
// (the tab's name: with no spells in the game, 28-witch.js HSPELL_ON, it is the forge's alone)
const HFORGE_N = HSPELL_ON ? 'FORGE & MAGIC' : 'THE FORGE';
const HLED_KEY = { KeyB: 'build', KeyT: 'town', KeyK: 'army', KeyF: 'forge', KeyU: 'upgrades', KeyJ: 'quests', KeyL: 'town' };   // (Z X C V are the spells: 28-witch.js)
// (6.5) the key table: every key a line names is read from here, never written into the line, so a line can't name the
// wrong key again. The ledger's tabs are HLED_KEY's; the rest are HKEY's, which the tick (15-warden.js), the order
// wheel (6-army.js) and hearthKey read too. On a phone: the button, or the ledger's tab, by its name
const HKEY = { use: 'KeyE', salve: 'KeyH', pot: 'KeyG', orders: 'KeyQ', map: 'KeyM', board: 'Tab', realm: 'KeyR', turn: 'KeyR', view: 'Tab', people: 'KeyL', give: 'KeyN', call: 'KeyY' };   // (map: the board, at its map; board: on it, the other page, the war table. 6.8: 97-map.js. give, call: with a friend in the town, 98-together.js)
const HKEY_PHONE = { use: 'USE', salve: 'HEAL', pot: 'POT', orders: 'ORDERS', map: 'MAP', board: 'WAR TABLE', realm: 'THE FLAG', view: 'THE EYE', build: 'BUILD', town: 'TOWN', army: 'ARMY', forge: HFORGE_N, upgrades: 'UPGRADES', quests: 'QUESTS', people: 'TOWN, PEOPLE', give: 'GIVE', call: 'CALL' };
function hKeyCode(what) { if (HKEY[what]) return HKEY[what]; for (const k in HLED_KEY) if (HLED_KEY[k] === what) return k; return ''; }
// the key's own letter as a keycap shows it ('B', 'TAB'), and the word a line uses (a phone's button name instead)
const hKeyLetter = what => { const k = hKeyCode(what); return k.startsWith('Key') ? k.slice(3) : k.toUpperCase(); };
const hKey = what => mobileDevice ? HKEY_PHONE[what] || what.toUpperCase() : hKeyLetter(what);
// ' (B)' after a place in the ledger, on a keyboard only
const hKeyAfter = what => mobileDevice ? '' : ' (' + hKeyLetter(what) + ')';
// open the ledger at a tab (and a part of it). The tab that is open already, asked for again with no part named, shuts it
function hLedger(tab, sec) {
  if (!HS || !onlineCanBuild()) return; const open = UI.open === 'town', T = hLedTab(tab);
  if (open && HLED.tab === T.id && (!sec || HLED.sec[T.id] === sec)) { if (!sec) { closeUI(); sfx('ui'); } return; }
  if (!open) { closeUI(); UI.open = 'town'; HLED.openAt = [mouse.x, mouse.y]; }
  HLED.grp = null;
  if (HLED.tab !== T.id || (sec && HLED.sec[T.id] !== sec)) UI.scroll = 0;
  hDockSeen(T.id);   // (2.3: the tab has been opened: its pip goes)
  HLED.tab = T.id; if (sec && T.secs) HLED.sec[T.id] = sec; TOWN.place = null; HARMY.wheel = null; sfx('ui');
}
// the window: its tabs along the top, the parts of the open one under them, and the page
function drawTownBook(c) {
  const S = HS; if (!S) { closeUI(); return; }
  const uw = VS.uw, uh = VS.uh, w0 = min(uw - 10, 500), [x, y, w, h] = hPanelAt(w0, min(uh - 28, w0 < 400 ? 440 : 292), 6);   // (a phone held upright: narrower, so taller)
  const T = hLedTab(HLED.tab), sec = HLED.sec[T.id], tabs = hLedTabs().filter(q => q === T || hDockShow(q.id));   // (U.6: the tabs the dock has, and the open one)
  const magic = T.id === 'forge' && hGrimAny() && HGRIM_TABS.some(t => t.k === sec);   // (a page of the grimoire: the book's own colour)
  hPlate(c, x, y, w, h, 'panel', magic ? '#c58cf2' : undefined); hit(x, y, w, h, () => { }); TOWN.tipBox = { x, y, w, h }; hPlaque(c, x + w / 2, y - 5, T.title, magic ? { col: '#efd6ff' } : undefined);
  hBtn(c, x + w - 17, y + 6, 12, 11, 'x', () => { closeUI(); sfx('ui'); }, { tag: 'btn:close ledger' });
  // (the tabs share the width; on a narrow window, only their pictures. Flat, like the parts under them: the open one is lit, over a line of ember)
  // (at a desk a name is never drawn smaller. Where an equal share would cut one short, or leave one without its picture
  // beside others that keep theirs, the width goes by the length of the names: every tab has the same room about its
  // name, and all of them carry their picture or none does. Only where the bare names will not go in: pictures alone)
  const tot = w - 30 - (tabs.length - 1) * 2, tw = floor(tot / tabs.length), byLen = !mobileDevice && tabs.some(q => tw - 11 - q.ic.width < textW(q.n));
  const spare = floor((tot - tabs.reduce((a, q) => a + textW(q.n) + 8, 0)) / tabs.length), pic = byLen ? spare < 0 : tw < 44, pics = pic || !byLen || tabs.every(q => spare >= 3 + q.ic.width);
  const tabW = q => byLen && !pic ? textW(q.n) + 8 + spare : tw; let tx = x + 7;
  for (const q of tabs) {
    const say = q.id === 'forge' ? hForgeWaits() : '';
    const wq = tabW(q);
    hBtn(c, tx, y + 6, wq, 15, pic ? '' : q.n, () => hLedger(q.id), { flat: 1, on: q === T, icon: pics ? q.ic : undefined, tag: 'btn:tab ' + q.id, tip: [[q.title, HUI.gold, q.ic], ...wrapText(q.tip, 190).map(l => [l, HUI.dim]), ...(say ? wrapText(say, 190) : []).map(l => [l, HUI.gold]), ...(mobileDevice ? [] : [['key: ' + q.key, HUI.mute]])] });
    if (hLedHint(q.id)) { c.fillStyle = HUI.ink; c.fillRect(tx + wq - 5, y + 5, 5, 5); c.fillStyle = HUI.gold; c.fillRect(tx + wq - 4, y + 6, 3, 3); }   // (a gold mark: something can be done there now)
    tx += wq + 2;
  }
  let cy = y + 26;
  if (T.secs) {
    const secs = hLedSecs(T), ew = T.id === 'forge' && hWitchOn() ? 76 : 0, room = w - 16 - ew, pics = secs.reduce((a, q) => a + textW(q[1]) + (q[2] ? 25 : 15), 0) <= room;
    let sx = x + 8; for (const [id, n, ic] of secs) { const bw = textW(n) + (ic && pics ? 22 : 12); hBtn(c, sx, cy, bw, 12, n, () => { if (HLED.sec[T.id] !== id) { HLED.sec[T.id] = id; UI.scroll = 0; HGRIM.slot = -1; HGRIM.pick = ''; sfx('ui'); } }, { flat: 1, on: sec === id, icon: pics && ic || undefined, tag: 'btn:sec ' + id }); if (T.id === 'forge' && ((id === 'runes' && hRuneWaits()) || (id === 'spells' && hSpellWaits()))) { c.fillStyle = HUI.ink; c.fillRect(sx + bw - 4, cy - 2, 5, 5); c.fillStyle = HUI.gold; c.fillRect(sx + bw - 3, cy - 1, 3, 3); } sx += bw + 3; }   // (6.13: a gold mark where a rune waits to be cut, or a spell to be put to hand)
    if (ew) hLedEssence(c, x + w - 8 - ew + 4, cy + 1, ew - 4);
    c.fillStyle = HUI.br[1]; c.fillRect(x + 8, cy + 15, w - 16, 1); cy += 19;
  } else cy += 2;
  T.draw(c, x + 8, cy, w - 16, y + h - 7 - cy, sec);
  // (6.4: a question asked from in here (REKINDLE THE EMBER's) stands over the page, which takes no press while it is up)
  if (hearthSpeed() < 1) hWaitSay(c, x, y, w, h, 'read');   // (6.12: the day waits while it is open, and it says so: 83-holds.js)
  if (TOWN.ask && hMsgStage() === 'ask') { TOWN.tip = null; c.fillStyle = 'rgba(8,6,14,.45)'; c.fillRect(0, 0, uw, uh); hit(0, 0, uw, uh, () => { }); hAskDraw(c, () => { }); }
  if (TOWN.tip && hLedTipOk()) hTipDraw(c, TOWN.tip);   // (6.4: nothing from where the pointer happened to be as the ledger opened)
}
// a gold mark on a tab where something can be done now
function hLedHint(id) {
  const S = HS;
  if (id === 'upgrades') return hHallLv() > 0 && !S.res && HTECH.some(T => !hResearchWhy(T));
  if (id === 'forge') return (hForgeLv() > 0 && hArmsList().some(o => !o.why)) || !!hForgeWaits();   // (6.13: a rune waits to be cut, a spell to be put to hand: 34-grimoire.js)
  if (id === 'army') return S.army.length > 0 && ([0, 1, 2].some(i => !hDrillWhy(i)) || ['w', 'a'].some(k => !hArmsWhy(k)));
  return false;
}

// ---------------- BUILD ----------------
// what can be built, in groups. ('gate' is the palisade across both roads, and the stone wall after it. 'clear' is no
// building: it marks trees on the land for felling; nor is 'pave', which lays setts square by square: 58-decor.js.
// Everything else goes anywhere on the land: 47-freeform.js)
const HLED_GRP = [['THE LONGHOUSE AND HOMES', ['keep', 'house', 'store']], ['THE LAND', ['clear', 'lamp', 'brazier', 'campfire']], ['FOOD AND MATERIALS', ['farm', 'mill', 'well', 'lumber', 'mason', 'mine']],
  ['CRAFT AND TRADE', ['lodge', 'sawmill', 'stoneworks', 'forge', 'market']], ['DEFENCE AND MILITARY', ['gate', 'tower', 'barracks', 'range', 'stables', 'kennel']],
  ['TOWN LIFE', ['tavern', 'healer', 'apothecary', 'council']],
  ['THE VILLAGE', ['pave', 'flowers', 'seat', 'paling', 'drywall', 'waypost', 'banner', 'firebowl']]];   // (the witch's tower and the runic shrine are no longer built: there are no spells. 28-witch.js HSPELL_ON)
// can the warden lay anything out from where they stand: only at home, where the plots can be seen
const hPlaceHome = () => { const u = HU.cmd; return !!u && hAtHome(u.x) && abs(u.y - 184) < 150 && !HWD.fall; };
// (a wayfire is lit wherever you are)
const hPlaceCan = kind => kind === 'campfire' ? !!HU.cmd && !HWD.fall : hPlaceHome();
// all there is to know of one kind before it is built: its name, price, picture, what it does, how many stand, and why it
// cannot be laid out now (or '')
function hBuildInfo(kind) {
  const S = HS;
  if (kind === 'gate') {
    const top = HGATE.length - 1, lv = max(hGateOf(-1).lv, hGateOf(1).lv), N = HGATE[min(top, lv + 1)], both = hGateOf(-1).lv >= top && hGateOf(1).lv >= top, open = [-1, 1].filter(s => !hGateWhy(s));
    return { kind, n: N.n, c: N.c, s: hearthSprite('gate', min(top, lv + 1), 0), d: 'Shuts a road into the town: whoever comes down it must break the gate first. Your own people pass through.', have: [-1, 1].filter(s => hGateOf(s).lv).length + ' of 2 roads',
      why: !hCraftKnown('gate') ? hCraftWhy('gate') : both ? 'both roads have gatehouses' : S.fire < 2 ? hNeedFire(2) : hRaidOn() ? 'not while they are at it' : open.length ? '' : hGateWhy(hGateOf(-1).lv <= hGateOf(1).lv ? -1 : 1), lv: HGATE.slice(1).map(q => q.n) };
  }
  if (kind === 'clear') { const n = S.fell.length; return { kind, n: 'CLEAR TREES', c: null, s: hearthSprite('tree', 3, 0), d: 'Mark trees on the land to be felled: the idle folk cut them down, the wood goes to the store, and the ground is clear to build on. Whatever is put down on wooded ground has its own trees felled first.', have: n ? n + ' marked' : '', why: S.fire < 1 ? hNeedFire(1) : '', lv: null }; }
  if (kind === 'pave') { const P = BALANCE_CONFIG.village.pave, n = S.life ? S.life.pave.length : 0; return { kind, n: 'PAVE THE GROUND', c: hC({ stone: P.stone }), s: hearthSprite('setts', 1, 0), d: 'Lay setts over open ground or the road, square by square, a stone a square. Feet are quicker on them, as on a worn path, and a home with paving at its door is the more comfortable. Lifted again, a square gives its stone back.', have: n ? n + ' paved' : '', why: !hCraftKnown('pave') ? hCraftWhy('pave') : S.fire < 1 ? hNeedFire(1) : n >= P.most ? P.most + ' squares are paved: that is the most' : hStockN('stone') < P.stone ? 'not enough stone' : '', lv: null }; }
  const D = HB[kind]; let n = 0; for (const k in S.lots) if (S.lots[k].k === kind) n++;
  return { kind, n: D.lv[0].n, c: D.lv[0].c, s: hearthSprite(kind, 1, 0), d: D.d, have: n ? n + ' standing' : '', why: hKindWhy(kind), row: D.row, lv: D.lv.map(q => q.n), foot: hFoot(kind, 1, 0) };
}
// (what each is for, in a few words: the one line of the tip over its row in BUILD, whose name can be read already. No
// figures and no how: those are found out by having one. tests/hearth/plain.py)
const HB_FOR = {
  keep: "the town's own hall: beds, and more room in the stores", house: 'beds: wanderers stay where there are some free', store: 'room to keep more of everything',
  clear: 'mark trees to be felled, for the wood and the ground', lamp: 'light between the buildings after dark', brazier: 'a ring of new land, out past the edge', campfire: 'a fire out in the country, to rest and mend by',
  farm: 'food, for two pairs of hands', mill: 'the fields give more, and the town eats less', well: 'every field gives more', lumber: 'its folk bring wood home', mason: 'its folk bring stone home', mine: 'its folk dig ore out from under the hill',
  sawmill: 'planks out of wood; rams and ladders too, for a siege', forge: 'iron out of ore, and arms for you and the soldiers', stoneworks: 'squared blocks out of rough stone', market: 'trades what you have plenty of for what is short', lodge: 'more buildings go up at once, and sooner',
  barracks: 'makes soldiers of folk with no trade', tower: 'an archer up high, who sees a raid sooner', gate: 'whoever comes down the road must break it first', kennel: 'pens for beasts brought home from the dens', range: 'arrows fly further, and strike harder', stables: 'horses: a party is out and home again sooner',
  healer: 'the hurt are mended here, and the wounded are up sooner', tavern: 'word of a warm room brings wanderers', council: "where the town's best minds meet, and learn", apothecary: 'salves take less food, and mend more',
  pave: 'feet go quicker on it, and homes like it at their door', flowers: 'the homes about it are the more comfortable', seat: 'somewhere to sit of an evening', paling: 'lengths go side by side, and feet go round', drywall: 'lengths go side by side, and feet go round',
  waypost: 'points the way for those who come up the road', banner: "the town's own colours, on a pole", firebowl: 'light after dark, and somewhere warm to stand'
};
// the plots one kind could go on now: only a gate has them (across a road, at the lamp); everything else goes on the land
function hPlaceKeys(kind) { return kind === 'gate' ? ['gw', 'ge'].filter(k => !hGateWhy(k === 'gw' ? -1 : 1)) : []; }
const HLED_MORE = {}, HLED_GSHORT = { 'THE LONGHOUSE AND HOMES': 'HOMES', 'THE LAND': 'LAND', 'FOOD AND MATERIALS': 'FOOD', 'CRAFT AND TRADE': 'CRAFT', 'DEFENCE AND MILITARY': 'DEFENCE', 'TOWN LIFE': 'LIFE', 'MYSTICISM': 'MYSTIC', 'THE VILLAGE': 'VILLAGE', 'PLANS TO LEARN': 'PLANS' };
function hLedBuild(c, x, y, w, h) {
  const S = HS, home = hPlaceHome(), cols = w >= 380 ? 2 : 1, cw = floor((w - (cols - 1) * 8) / cols), rh = 23, fh = 14, q = S.queue.filter(k => S.lots[k] && S.lots[k].up), qh = q.length ? 22 : 0, goal = hGoal(), gk = goal && goal.build && !goal.up ? goal.build : null;
  // each group: its rows in order (2.6: the goal's building first, then what can be laid out now, then what wants only
  // goods; what the fire does not allow yet folds into one row, 'LATER: N', opened with a press)
  const cells = [];
  for (const [g, kinds] of HLED_GRP) {
    const rows = kinds.filter(k => hCraftKnown(k)).map(k => hBuildInfo(k)); if (!rows.length) continue;   // (U.4: only what the town knows how to build; a group with nothing in it is not there. 98-craft.js)
    for (const B of rows) { B.goal = B.kind === gk; B.lock = B.why && !B.why.startsWith('not enough') ? 1 : 0; B.rank = B.goal ? 0 : !B.why ? 1 : !B.lock ? 2 : 3; if (!B.why && B.kind !== 'gate' && B.kind !== 'clear' && B.kind !== 'pave' && B.kind !== 'campfire' && B.kind !== 'brazier' && !(HB[B.kind] && HB[B.kind].decor)) { const R = hKindRoom(B.kind); if (R && R.tried && !R.n) B.room = 'no room for a ' + B.foot[0] + ' by ' + B.foot[1] + ' yet: ' + R.fix; } }
    rows.sort((a, b) => a.rank - b.rank); const open = rows.filter(B => !B.lock || B.goal), locked = rows.filter(B => B.lock && !B.goal), more = !!HLED_MORE[g] && locked.length > 0;
    cells.push({ g, rows: more ? [...open, ...locked] : open, fold: !more && locked.length ? locked : null, more, ch: 12 + (more ? open.length + locked.length : open.length) * rh + (locked.length ? fh : 0) + 4 });
  }
  // (U.4: after them, the plans that could be learned next, each with how: 98-craft.js)
  { const P = hCraftShown(goal && goal.craft, cols === 1), pw = cw - 6; if (P.length) { const L = P.map(k => [k, hCraftRowH(k, pw)]), later = hCraftLeftN() - P.length; cells.push({ g: 'PLANS TO LEARN', plans: L, later: later > 0 ? '+' + later + ' later' : '', rows: [], fold: null, more: false, ch: 12 + L.reduce((a, q) => a + q[1] + 2, 0) + 4 }); } }
  // the groups' tabs along the top: a press scrolls to one
  // (each as wide as its word wants, and an even share of what is left over)
  const tabs = cells.filter(G0 => G0.rows.length || G0.fold || G0.plans), gn = G0 => HLED_GSHORT[G0.g] || G0.g, more0 = floor((w - (tabs.length - 1) * 2 - tabs.reduce((a, G0) => a + textW(gn(G0)), 0)) / max(1, tabs.length)); let tx0 = x; const place = [], colH = new Array(cols).fill(0);
  for (const G0 of cells) { let k = 0; for (let i = 1; i < cols; i++) if (colH[i] < colH[k]) k = i; place.push([G0, k, colH[k]]); colH[k] += G0.ch; }
  const need = max(...colH), top0 = y + 16, say = !S.fire ? 'Light the hearth first: a town is built round its fire.' : !home ? 'You are out in the country: walk home to lay a building out.' : '', room = h - 16 - qh - (say ? 12 : 0), pages = max(0, ceil((need - room) / rh)), sc = clamp(UI.scroll | 0, 0, pages); UI.scroll = sc; const off = sc * rh;
  // (one of them lit: the one pressed, until the list is moved by hand, and its heading with it, since a list that all fits
  // does not move; else the first of those at the top)
  const at = G0 => place.find(p => p[0] === G0)[2], pressed0 = HLED.grp && HLED.grp.sc === sc && tabs.find(G0 => G0.g === HLED.grp.g), lit = pressed0 || tabs.find(G0 => at(G0) - off <= 0 && at(G0) + G0.ch - off > 0);
  for (const G0 of tabs) { const tw0 = textW(gn(G0)) + more0; hBtn(c, tx0, y, tw0, 12, gn(G0), () => { UI.scroll = clamp(round(at(G0) / rh), 0, pages); HLED.grp = { g: G0.g, sc: UI.scroll }; sfx('ui'); }, { flat: 1, on: G0 === lit, tag: 'btn:group ' + gn(G0) }); tx0 += tw0 + 2; }
  HIT_CLIP = { y0: top0, y1: top0 + room }; c.save(); c.beginPath(); c.rect(x - 2, top0 - 1, w + 4, room + 1); c.clip();
  for (const [G0, k, top] of place) {
    const gx = x + k * (cw + 8); let gy = top0 + top - off; hHead(c, gx, gy, cw - (pages ? 6 : 0), G0.g, G0 === pressed0 ? HUI.ember : HUI.gold, G0.later || undefined); gy += 12;
    if (G0.plans) for (const [key, ph] of G0.plans) { if (gy + ph > top0 - ph && gy < top0 + room) hCraftRow(c, gx, gy, cw - 6, ph, key); gy += ph + 2; }
    for (const B of G0.rows) { if (gy + rh > top0 - rh && gy < top0 + room) hBuildRow(c, gx, gy, cw - (pages ? 6 : 0), rh - 2, B, home || B.kind === 'campfire'); gy += rh; }
    if (G0.fold) { const F = G0.fold, s2 = 'LATER: ' + F.length; if (gy + fh > top0 - fh && gy < top0 + room) { hPlate(c, gx, gy, cw - (pages ? 6 : 0), fh - 2, 'row'); c.drawImage(HUI_IC.lock, gx + 4, gy + 2); drawText(c, fitText(s2, cw - 30), gx + 15, gy + 2, HUI.mute); hit(gx, gy, cw, fh - 2, () => { HLED_MORE[G0.g] = 1; sfx('ui'); }, false, 'btn:more ' + (HLED_GSHORT[G0.g] || G0.g)); } gy += fh; }
    else if (G0.more) { if (gy + fh > top0 - fh && gy < top0 + room) { hPlate(c, gx, gy, cw - (pages ? 6 : 0), fh - 2, 'row'); drawText(c, 'FEWER', gx + 15, gy + 2, HUI.mute); hit(gx, gy, cw, fh - 2, () => { HLED_MORE[G0.g] = 0; sfx('ui'); }, false, 'btn:fewer ' + (HLED_GSHORT[G0.g] || G0.g)); } gy += fh; }
  }
  c.restore(); HIT_CLIP = null;
  // (2.6: how long the list is, in sight: a bar down its right edge, and the page count)
  if (pages) { const bx = x + w - 3, bh = room, kh = max(12, round(bh * room / need)), ky = top0 + round((bh - kh) * sc / pages); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(bx, top0, 3, bh); c.fillStyle = HUI.gold; c.fillRect(bx, ky, 3, kh); const s2 = (sc + 1) + '/' + (pages + 1) + ' (' + pwheel() + ')'; drawText(c, s2, x + w - 6 - textW(s2), top0 + room - 8, HUI.mute); }
  let by = top0 + room + 2;
  if (say) { drawText(c, say, x, by, S.fire ? HUI.bad : HUI.want); by += 12; }
  // what is going up now, in the order the builders take it
  if (q.length) {
    const sn = hSitesN(), lb = 'ALL', lw = textW(lb) + 12;   // (the first so many go up at once; TOWN > GOING UP lists them all, in the order they were laid out: 91-builders.js. 9.2: it was REORDER, while that page could move one along the line)
    hPlate(c, x, by, w, qh - 4, 'inset'); c.drawImage(HUI_IC.hammer, x + 4, by + 5); let qx = x + 16; drawText(c, 'GOING UP', qx, by + 5, HUI.dim); qx += textW('GOING UP') + 8;
    hBtn(c, x + w - lw - 3, by + 2, lw, 14, lb, () => hLedger('town', 'queue'), { tag: 'btn:going up', tip: [['GOING UP', HUI.gold, HUI_IC.hammer], ['the first ' + sn + ' go up at once, the rest in the order they were laid out', HUI.dim]] });
    for (const key of q.slice(0, 4)) { const L = S.lots[key], nm = HB[L.k].lv[L.lv].n, bw = 34, tw2 = min(textW(nm), 120), on = q.indexOf(key) < sn; if (qx + tw2 + bw + 12 > x + w - lw - 6) break; drawText(c, fitText(nm, 120), qx, by + 5, on ? HUI.gold : HUI.text); hBar(c, qx + tw2 + 4, by + 7, bw, 3, L.b, HUI.gold, { shine: on }); qx += tw2 + bw + 14; }
  }
}
// one kind: its picture, its name and price (always: what is short in red), how many stand, why not (after the price),
// and a star when it is the goal's; a press lays it out (a drag carries it to a plot). A row on the page, a thin rule under
// it: lit under the pointer, in gold where it is the goal's. Its name is plain, grey while it cannot be had, gold for those two
function hBuildRow(c, x, y, w, h, B, home) {
  const off = !!B.why || !home, over = inR(x, y, w, h) && !off;
  hRow(c, x, y, w, h, (over ? 1 : 0) + (B.goal ? 2 : 0));
  c.globalAlpha = off ? .45 : 1; hThumb(c, B.s, x + 2, y + 1, 26, h - 2); c.globalAlpha = 1;
  const tag = B.goal ? 'your goal' : B.have, nw = w - 36 - (tag ? textW(tag) + 6 : 0) - (B.goal ? 10 : 0); let nx = x + 32; if (B.goal) { c.drawImage(HUI_IC.star, nx, y + 2); nx += 10; }
  textS(c, fitText(B.n, nw), nx, y + 2, B.goal || over ? HUI.gold : off ? HUI.dim : HUI.text);
  if (tag) drawText(c, tag, x + w - 4 - textW(tag), y + 2, B.goal ? HUI.gold : HUI.mute);
  const tip0 = TOWN.tip; let cut = 0; { let cx = x + 32; if (B.c) { c.globalAlpha = off ? .7 : 1; cx += hCostRow(c, B.c, cx, y + 11, false) + 6; c.globalAlpha = 1; }
    // (why not, or that the land has no room for it: whole, a little smaller where it must be; else by its first words,
    // whole ('no room for a 3 by 3 yet'), and the tip says the rest. It was cut short with dots, in every window)
    const note = B.why || B.room; if (note) { const room = x + w - 4 - cx, col = B.why ? HUI.bad : '#ffb04a', head = note.split(': ')[0], say = s => hTextWhole(c, s, cx, y + 11, room, col); cut = textW(note) > room; if (!say(note) && !(head !== note && say(head))) drawText(c, fitText(note, room), cx, y + 11, col); } }
  // (the tip's one line: what it is for; or, where the row had no room for the whole of why not, that)
  const tip = [[B.n, HUI.gold, HUI_IC.hammer], cut ? [B.why || B.room, B.why ? HUI.bad : '#ffb04a', null, 1] : HB_FOR[B.kind] && [HB_FOR[B.kind], HUI.paper, null, 1], ...wrapText(B.d, 200).map(l => [l, HUI.paper])].filter(Boolean);
  if (B.lv && B.lv.length > 1) tip.push(['raised later: ' + B.lv.slice(1).map(s => s.toLowerCase()).join(', '), HUI.dim]);
  tip.push([B.kind === 'gate' ? 'it goes across a road, at the lamp' : B.kind === 'clear' ? 'on the land: over the trees you want gone' : B.kind === 'pave' ? 'on the land: over open ground or the road' : B.kind === 'brazier' ? 'just past the land: the ring it claims is land too' : B.kind === 'campfire' ? 'anywhere near where you stand, out in the country too' : 'anywhere on the land: ' + B.foot[0] + ' by ' + B.foot[1] + (B.foot[0] * B.foot[1] > 1 ? ' squares' : ' square') + (HB[B.kind] && HB[B.kind].decor ? ', and close up to others of its sort' : ''), HUI.mute]);
  if (B.room) tip.push([B.room, '#ffb04a']);
  if (B.why || !home) tip.push([B.why || 'walk home to lay it out', HUI.bad]); else tip.push([(mobileDevice ? 'touch it' : 'click it, or drag it') + (B.kind === 'gate' ? ', then a glowing gateway' : B.kind === 'clear' ? ', then mark the trees' : B.kind === 'pave' ? ', then press and drag over the ground' : ', then put it down on the land'), HUI.good]);
  if (inR(x, y, w, h) && hLedTipOk()) { if (TOWN.tip === tip0) TOWN.tip = tip; hNeedOn(B.c); }   // (over its price, what the price says of the fire wins: hCostRow)
  if (!off) hit(x, y, w, h, () => hPlaceStart(B.kind, true), false, 'btn:build ' + B.kind); else hTipOff(x, y, w, h, B.why || 'walk home to lay it out');
}

// ---------------- laying a building out ----------------
// (a press on a row of BUILD: the ledger shuts and the plots the building can go on glow. A press on one of them builds it
// there; so does letting go over one after a drag from the ledger. Escape, or the right button, puts it away. Shift keeps
// it in hand for another)
function hPlaceStart(kind, drag) {
  if (!hPlaceCan(kind)) { sfx('deny'); return; } const B = hBuildInfo(kind); if (B.why) { sfx('deny'); return; }
  TOWN.place = { k: kind, drag: drag ? 1 : 0, x0: mouse.x, y0: mouse.y, moved: 0, seed: (Math.random() * 97) | 0, g: null, pin: null, paint: 0 }; TOWN.sel = null; TOWN.razeAsk = null; closeUI(); sfx('ui');
}
const hPlaceOk = key => { const P = TOWN.place; return !!P && !!key && (P.k === 'gate' ? (key === 'gw' || key === 'ge') && !hGateWhy(key === 'gw' ? -1 : 1) : !hWhyNot(key, P.k)); };
function hPlaceDo(key) {
  const P = TOWN.place; if (!P || !hPlaceOk(key)) { sfx('deny'); return false; }
  const ok = P.k === 'gate' ? hGateLay(key === 'gw' ? -1 : 1) : hBuild(key, P.k);   // (8.7: laid out, and built by hand)
  if (ok) { const gate = key === 'gw' || key === 'ge', at = gate ? null : hLotAt(key); hFx('ring', gate ? hGateX(key === 'gw' ? -1 : 1) : at[0], gate ? HPLAN.walk : at[1] - 12, { life: 20, r: 26, col: '#ffd35a' }); if (!(keys.ShiftLeft || keys.ShiftRight) || hBuildInfo(P.k).why) TOWN.place = null; }
  return ok;
}
// put what is in hand down where its ghost stands (true if it went); shift keeps another in hand
function hPlacePut() {
  const P = TOWN.place, g = hPlaceGhost(); if (!g) return false; if (g.why) { sfx('deny'); return false; }
  if (P.move) return hConMovePut(P, g);   // (a building taken up to be moved: 59-construct.js)
  if (P.k === 'brazier' && hBrazierGain(g.x, g.y).n < BALANCE_CONFIG.build.brazier.least) { hBrazierAsk(P, g.x, g.y); return false; }   // (8.6: one that adds no land asks first)
  return hPlaceAt(P, g.x, g.y);
}
function hPlaceAt(P, x, y) {
  const key = hBuildAt(P.k, x, y, P.seed); if (!key) return false;
  hFx('ring', x, y - 10, { life: 20, r: 26, col: '#ffd35a' }); P.seed = ((Math.random() * 97) | 0) + (P.seed >= HFLIP ? HFLIP : 0); P.g = null; P.pin = null;   // (the next one turned as this one was)
  if (!(keys.ShiftLeft || keys.ShiftRight) || hBuildInfo(P.k).why) TOWN.place = null; return true;
}
// (8.6) a border brazier that would claim no new ground: the question holds the game (7-raids.js hAsk). NOT HERE (or
// Escape) keeps it in hand to be set further out; LIGHT IT HERE puts it where it was
function hBrazierAsk(P, x, y) {
  const c = hGoalCost(HB.brazier.lv[0].c).map(p => p[2] + ' ' + p[0]).join(' and ');
  hAsk('NO NEW LAND HERE', '#ffb347', ['Its ring would lie all on land the fire holds already: it claims nothing new here.', 'Light it here all the same, for ' + c + '?'],
    [['NOT HERE', () => { }, 0, '', 'btn:brazier not here'], ['LIGHT IT HERE', () => { if (TOWN.place === P) hPlaceAt(P, x, y); }, 0, '', 'btn:brazier light']]);
  TOWN.ask.esc = () => { };
}
function hPlaceClick(btn) {
  if (TOWN.ask) return;   // (a question is up: the press is for it)
  const P = TOWN.place; TOWN.mx = TOWN.vl + mouse.x / (TOWN.z || 2); TOWN.my = TOWN.vt + mouse.y / (TOWN.z || 2);   // (where the press is now, not where the pointer was last drawn)
  if (P.k === 'clear') { if (btn !== 0) { if (!hClearAt(TOWN.mx, TOWN.my, true)) { TOWN.place = null; sfx('ui'); } } else { hClearAt(TOWN.mx, TOWN.my); P.paint = 1; } return; }   // (the right button takes marks off, or puts it away)
  if (P.k === 'pave') { if (btn !== 0) { if (!hPaveAt(TOWN.mx, TOWN.my, true)) { TOWN.place = null; sfx('ui'); } } else { hPaveAt(TOWN.mx, TOWN.my); P.paint = 1; } return; }   // (and lifts a square of setts, or puts it away)
  if (btn !== 0) { TOWN.place = null; sfx('ui'); return; }
  if (P.k === 'gate') { const k = TOWN.hoverKey; if (hPlaceOk(k)) hPlaceDo(k); else sfx('deny'); return; }
  const g = hPlaceGhost(); if (!g) return;
  if (mobileDevice && P.pin !== g.at) { P.pin = g.at; sfx('ui'); return; }   // (under a finger: the first touch shows where it would go, a second on the same spot puts it there)
  hPlacePut();
}
// each frame: a drag out of the ledger ends where the button is let go; CLEAR TREES marks all it is dragged over
function hPlaceTick() {
  const P = TOWN.place; if (!P) return; if (!hPlaceCan(P.k) || HWD.danger && hRaidOn() && P.k === 'gate' || UI.open) { TOWN.place = null; return; }
  if (P.k === 'clear') { if (P.paint) { if (mouse.held) hClearAt(TOWN.mx, TOWN.my); else P.paint = 0; } return; }
  if (P.k === 'pave') { if (P.paint) { if (mouse.held) hPaveAt(TOWN.mx, TOWN.my); else P.paint = 0; } return; }
  if (!P.drag || TOWN.ask) return; if (abs(mouse.x - P.x0) + abs(mouse.y - P.y0) > 12 * VS.ui) P.moved = 1;
  if (!mouse.held) { P.drag = 0; if (P.moved) { if (P.k !== 'gate') { const g = hPlaceGhost(); if (g && !g.why) hPlacePut(); } else if (hPlaceOk(TOWN.hoverKey)) hPlaceDo(TOWN.hoverKey); } }
}
// over the ground: the land's edge, and the squares the thing in hand would take with a ghost of it over them; a gate's
// plots (across the roads) glow
function hPlaceDraw(c) {
  const P = TOWN.place; if (!P) return; const t = performance.now(), k = .5 + .5 * sin(t / 220), hk = TOWN.hoverKey;
  if (P.k !== 'gate') { hClaimDraw(c, k, P.k); if (P.k === 'clear') hClearDraw(c, k); else if (P.k === 'pave') hPaveDraw(c, k); else { if (!P.move && !HB[P.k].decor && P.k !== 'brazier' && P.k !== 'campfire') hRoomDraw(c, P.k, k); hGhostDraw(c, k); } return; }   // (hRoomDraw: every place it could go, 69-first-hour.js)
  for (const key of hPlaceKeys(P.k)) {
    const [rx, ry, rw, rh] = hLotRect(key), on = key === hk; c.fillStyle = 'rgba(255,211,90,' + (on ? .2 : .06 + .06 * k).toFixed(3) + ')'; c.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);
    hFrame(c, rx, ry, rw, rh, on ? '#fff1a8' : 'rgba(255,211,90,' + (.55 + .35 * k).toFixed(3) + ')', on ? 8 : 5);
  }
  { const ks = hPlaceKeys(P.k), l = TOWN.vl, r = TOWN.vl + TOWN.vw, on = ks.some(q => { const R = hLotRect(q); return R[0] + R[2] > l + 8 && R[0] < r - 8; });
    if (!on) for (const sd of [-1, 1]) { const q = ks.find(q => sd < 0 ? hLotRect(q)[0] + hLotRect(q)[2] <= l + 8 : hLotRect(q)[0] >= r - 8); if (!q) continue; const R = hLotRect(q), ax = round(sd < 0 ? l + 6 : r - 6), ay = round(R[1] + R[3] / 2), b = round(3 * k);
      c.fillStyle = HUI.ink; for (let j = 0; j < 7; j++) c.fillRect(ax - sd * (j + b) - 1, ay - 6 + j, 3, 13 - 2 * j);   // (a glowing point, nodding toward them)
      c.fillStyle = '#ffd35a'; for (let j = 0; j < 6; j++) c.fillRect(ax - sd * (j + b), ay - 5 + j, 1, 11 - 2 * j); } }
  if (hk && hPlaceOk(hk) && P.k !== 'gate') {   // (a gate is a row of stakes across the road: its glowing frame says enough)
    const s = hearthSprite(P.k, 1, 0), [mx, by] = hLotAt(hk);
    c.globalAlpha = .55 + .15 * k; c.drawImage(s.cv, round(mx - s.ax), round(by - s.h)); c.globalAlpha = 1;
  }
}
// over a plot while a building is in hand: will it go here, and if not, why not
function hPlaceTip(key) {
  const P = TOWN.place;
  if (P.k === 'clear') return [['CLEAR TREES', HUI.gold, HUI_IC.hammer], [(mobileDevice ? 'touch and drag' : 'press and drag') + ' over the trees on the land', HUI.dim], [HS.fell.length + ' marked, of ' + BALANCE_CONFIG.build.clear.most + ' at most', HUI.mute]];
  if (P.k === 'pave') return hPaveTip();
  if (P.k !== 'gate') {
    const g = hPlaceGhost(); if (!g) return null; const n = g.chk.fell.length;
    const gain = P.k === 'brazier' && !P.move ? [hBrazierSay(hBrazierGain(g.x, g.y).n)] : [];   // (8.6: the land it would add)
    return g.why ? [['NOT HERE', HUI.bad, HUI_IC.lock], [g.why, HUI.bad, HUI_IC.lock, 1]] : [['PUT IT HERE', HUI.good, HUI_IC.tick], ...gain, [(mobileDevice ? (P.pin === g.at ? 'touch again' : 'touch') : 'click') + ': ' + (P.move ? 'move the ' + hNm(P.k, P.lv).toLowerCase() + ' here' : hBuildInfo(P.k).n.toLowerCase()), HUI.dim],
      ...(n ? [[n + (n > 1 ? ' tiles' : ' tile') + ' of wood to fell ' + (P.move ? 'for it' : 'first'), HUI.mute]] : []), ...(g.chk.ruin.length ? [['the old ruin gives up its stone', HUI.mute]] : [])];
  }
  const gate = P.k === 'gate', why = gate ? (key === 'gw' || key === 'ge' ? hGateWhy(key === 'gw' ? -1 : 1) : 'a gate goes across a road, at the lamp') : hWhyNot(key, P.k);
  return why ? [['NOT HERE', HUI.bad, HUI_IC.lock], [why === 'not here' ? 'not on this ground' : why, HUI.bad, HUI_IC.lock, 1]] : [['PUT IT HERE', HUI.good, HUI_IC.tick], [(mobileDevice ? 'touch' : 'click') + ': ' + hBuildInfo(P.k).n.toLowerCase(), HUI.dim]];
}
// the word over it all while a building is in hand
// (8.14) where it stood, for the news to start below it: [left, top, right, bottom, how solid]
function hPlaceHint(c, uw, y) {
  const P = TOWN.place; if (!P) return null; const B = hBuildInfo(P.k), mv = P.move && HS.lots[P.move], cost = mv ? hConMoveFee(mv) : B.c, s = (mv ? 'MOVING: ' + hDef(mv).n : (P.k === 'clear' ? 'MARKING: ' : P.k === 'pave' ? 'PAVING: ' : 'LAYING OUT: ') + B.n);
  const sub = P.k === 'gate' ? (mobileDevice ? 'touch' : P.drag ? 'let go over' : 'click') + ' a glowing gateway' + (mobileDevice ? '' : '.  shift: another.  esc or right-click: put it away')
    : P.k === 'clear' ? (mobileDevice ? 'touch and drag over the trees' : 'press and drag over the trees.  right-click: unmark, or put it away')
    : P.k === 'pave' ? (mobileDevice ? 'touch and drag over the ground' : 'press and drag over the ground.  right-click: lift a square, or put it away')
    : mv ? (mobileDevice ? 'touch where it should stand, then again' : 'click where it should stand.  ' + hKeyLetter('turn') + ': turn it.  esc or right-click: leave it be')
    : mobileDevice ? 'touch the land, then touch the same spot again' : (P.drag ? 'let go on the land' : 'click on the land') + '.  ' + hKeyLetter('turn') + ': turn it.  shift: another.  esc or right-click: put it away';
  // (beside the map, never over it: where one line of how-to is too long for the room left of the map, it is set in two)
  const turn = hConTurnable(P), tw = textW('TURN') + 12, M = TOWN.midX, room = M ? M[1] - HUD_M : uw, w1 = textW(s) + hCostW(cost) + 30, xt = turn ? tw + 4 : 0; let subs = [sub];
  if (max(w1, textW(sub) + 16) + xt > room) { const q = sub.split('.  '); let best = null; for (let i = 1; i < q.length; i++) { const a = q.slice(0, i).join('.  ') + '.', b = q.slice(i).join('.  '), m = max(textW(a), textW(b)); if (!best || m < best[0]) best = [m, a, b]; } if (best) subs = [best[1], best[2]]; }
  const w = max(w1, max(...subs.map(t => textW(t))) + 16) + xt, h = 16 + 9 * subs.length, x = M ? max(HUD_M, min(round((uw - w) / 2), M[1] - w)) : round((uw - w) / 2); hPlate(c, x, y, w, h, 'hud', HUI.gold); TOWN.placeAt = [x + w / 2, y + h + BALANCE_CONFIG.readable.tipGap];   // (6.4: NOT HERE / PUT IT HERE stands under this, clear of the warden and the hearth's E: 8-panels.js. 8.14: tw, TURN whole on its button: it read TUR..)
  c.drawImage(HUI_IC.hammer, x + 6, y + 4); textS(c, s, x + 17, y + 4, HUI.gold); hCostRow(c, cost, x + 25 + textW(s), y + 4, false); subs.forEach((t, i) => drawText(c, t, x + 8, y + 14 + i * 9, HUI.dim)); hNeedOn(cost);
  if (turn) hBtn(c, x + w - tw - (mobileDevice ? 18 : 4), y + 3, tw, 11, 'TURN', hConTurn, { tag: 'btn:turn', tip: [['TURN IT ABOUT', HUI.gold], ['it faces the other way; a fence or a wall runs north and south', HUI.dim]] });   // (59-construct.js)
  if (mobileDevice) hBtn(c, x + w - 16, y + 3, 12, 11, 'x', () => { TOWN.place = null; sfx('ui'); });
  return [x, y, x + w, y + h, 1];
}
// (kept plain, 63-calm.js: hPlaceHint's words are not drawn) a building in hand: only the buttons it needs, on a small
// plate at the top: TURN where it turns (at a keyboard its key does it too), and on a phone an x that puts it away.
// [left, top, right, bottom, how solid], or null where there is no button to show
function hPlaceBtns(c, uw, y, box) {
  const P = TOWN.place; if (!P) return null; const mv = P.move && HS.lots[P.move]; hNeedOn(mv ? hConMoveFee(mv) : hBuildInfo(P.k).c);   // (what its price takes from each store: marked under the top bar, in numbers)
  const turn = hConTurnable(P), mob = mobileDevice; if (!turn && !mob) return null;
  const tw = textW('TURN') + 12, w = 6 + (turn ? tw : 0) + (turn && mob ? 4 : 0) + (mob ? 14 : 0), h = 17, M = TOWN.midX; let x = M ? max(HUD_M, min(round((uw - w) / 2), M[1] - w)) : round((uw - w) / 2);
  // (on a phone the middle of the screen may be your wounds, where the pills down the left edge stand two abreast, or the
  // code a friend joins with: the buttons stand in the nearest place clear of it all, 8-panels.js hHudSpot)
  if (mob) { const at = hHudSpot(x, y, w, h, 1); if (at) [x, y] = at; }
  hPlate(c, x, y, w, h, 'hud'); if (box) box(x, y, w, h); TOWN.placeAt = [x + w / 2, y + h + BALANCE_CONFIG.readable.tipGap]; let bx = x + 3;   // (placeAt: PUT IT HERE / NOT HERE stands under it: 8-panels.js)
  if (turn) { hBtn(c, bx, y + 3, tw, 11, 'TURN', hConTurn, { tag: 'btn:turn' }); bx += tw + 4; }   // (59-construct.js)
  if (mob) hBtn(c, bx, y + 3, 12, 11, 'x', () => { TOWN.place = null; sfx('ui'); }, { tag: 'btn:put it away' });
  return [x, y, x + w, y + h, 1];
}

// ---------------- TOWN ----------------
function hLedTown(c, x, y, w, h, sec) { if (sec === 'queue') hTownQueue(c, x, y, w, h); else if (sec === 'people') hTownPeople(c, x, y, w, h); else if (sec === 'buildings') hLedBuildings(c, x, y, w, h); else if (sec === 'finds') hLedFinds(c, x, y, w, h); else if (sec === 'legacy') hLedLegacy(c, x, y, w, h); else hBookStores(c, x, y, w, h); }   // (FINDS: 60-explore.js. LEGACY: 62-endgame.js. GOING UP: 91-builders.js)
// everyone in the town, what each does, and a day's coming and going of what the town lives on; under it the jobs board
function hTownPeople(c, x, y, w, h) {
  const S = HS, hs = S.folk.length + ' here' + (S.army.length ? ', ' + S.army.length + ' under arms' : '') + ', beds for ' + hBeds() + (hIdle() ? ', ' + hIdle() + ' with no trade' : ''); drawText(c, hs, x + 2, y, HUI.dim);
  let fx = x + w - 2; for (const r of ['iron', 'food', 'stone', 'wood']) { const d = round(hRate(r)), s = (d > 0 ? '+' : '') + d; fx -= textW(s) + 14; c.drawImage(HICON[r], fx, y - 1); drawText(c, s, fx + 10, y, d < 0 ? HUI.bad : HRES_COL[r]); if (inR(fx - 1, y - 2, textW(s) + 12, 12)) TOWN.tip = [[r.toUpperCase() + ': ' + s + ' A DAY', HRES_COL[r], HICON[r]], ['as things stand: what comes in, less what is eaten, burned or worked up', HUI.dim]]; }
  // (and the town's mood, all told, where there is room for it: 55-homes.js)
  { const tm = hTownMood(), ms = tm ? 'the town is ' + tm[0] : '', mx = x + 2 + textW(hs) + 8; if (tm && mx + textW(ms) < fx - 6) { drawText(c, ms, mx, y, tm[1]); if (inR(mx - 1, y - 2, textW(ms) + 2, 12)) TOWN.tip = [['THE TOWN IS ' + tm[0].toUpperCase(), tm[1], HICON.folk], ['each is as content as their home makes them: a well, the tavern, paving and flowers near the door, good company', HUI.dim], ['the content work their trades the harder for it', HUI.mute]]; } }
  hJobsBoard(c, x, y + 12, w, h - 12);   // (5.3, 5.21: every yard and its hands, each of the town a row that can be moved, freed, drafted or followed: 92-people.js)
}

// ---------------- ARMY ----------------
function hLedArmy(c, x, y, w, h, sec) {
  const S = HS;
  if (sec === 'squads' || sec === 'soldiers') { const th = hLedTrain(c, x, y, w); y += th; h -= th; }   // (8.2: TRAIN, from here: 6-army.js)
  if (sec === 'squads') { hBookArmy(c, x, y, w, h); return; }
  const s = sec === 'soldiers' ? S.army.length + ' of ' + hArmyCap() + ' under arms' : sec === 'beasts' ? S.beasts.length + ' of ' + hPens() + ' pens' : S.fallen.length + ' names cut in the hearth stones';
  const sh = hQuiet(c, s, x + 2, y, w - 4, HUI.dim, 12); hPlate(c, x, y + sh, w, h - sh, 'inset');
  (sec === 'soldiers' ? hArmyRoll : sec === 'beasts' ? hBeastRoll : hFallenRoll)(c, x - 4, y + sh + 4, w + 8, h - sh - 4);
}

// ---------------- FORGE & MAGIC ----------------
// (8.3: a row for each thing the forge can make now; what waits on a bigger forge, a line for each level of it, said once and
// pressable (the forge's card, or BUILD with none); and once a forge stands, where iron comes from: SMELTING)
function hLedForge(c, x, y, w, h) {
  const S = HS, g = S.gear, fl = hForgeLv(), two = w >= 380, lw = two ? floor(w * .58) : w, rx = two ? x + lw + 8 : x, rw = two ? w - lw - 8 : w;
  // the forge's work for your own hands
  hHead(c, x, y, lw, 'ARMS AND TOOLS', HUI.gold, fl ? HB.forge.lv[fl - 1].n.toLowerCase() + (hSpoilMetal() ? ', +' + hSpoilMetal() + ' metal' : '') : 'no forge');   // (+: their smiths' craft, 53-conquest.js)
  let ly = y + 13; const all = hArmsList(), list = all.filter(o => !o.lv), rows = two ? list.length : min(list.length, 3);
  list.slice(0, rows).forEach(o => { ly += hForgeRow(c, x, ly, lw, o) + 2; });
  ly += hNeedFold(c, all.filter(o => o.lv).map(o => ({ n: o.n, s: o.why, kind: 'forge' })), x + 4, ly + 1, lw - 8) + 2;
  if (fl) { const b = hSmeltLine(c, x, ly + 1, lw); if (!two) ly = b; }
  // what you carry, and what the hearth can boil for you
  let ry = two ? y : ly + 4; hHead(c, rx, ry, rw, 'WHAT YOU CARRY', HUI.gold); ry += 13;
  const kit = [[HUI_IC.sword, HGEAR_W[g.w].n], [HUI_IC.heart, HGEAR_A[g.a].n + (g.sh ? ', a shield' : '')], [HUI_IC.pick, hToolOf().n], [HUI_IC.flask, 'salves: ' + g.salve + ' of ' + hSalveMax()], [HUI_IC.fire, 'fire pots: ' + g.pots + ' of ' + hPotMax()]];
  for (const [ic, s] of kit) { c.drawImage(ic, rx + 2, ry); drawText(c, fitText(s.toLowerCase(), rw - 16), rx + 13, ry + 1, HUI.text); ry += 10; }
  ry += 4; hHead(c, rx, ry, rw, 'AT THE HEARTH', HUI.ember); ry += 13;
  { const why = !S.fire ? 'the hearth is cold' : hSalveWhy();
    ry += hForgeRow(c, rx, ry, rw, { n: 'A SALVE', ic: HUI_IC.flask, c: hSalveCost(), why, d: hSatMend() + ', at once (' + hKey('salve') + '). boiled down over the fire: food and a piece of wood', make: hMakeSalve }) + 2; }
  if (S.fire >= 2) {   // (the fire's kin have a part of their own: this row is the way to it. 46-kin-page.js)
    const bw = textW('OPEN') + 14, s = S.kin.length + ' of ' + hKinCap() + ' burn, ' + Object.keys(S.kinT).length + ' of ' + HKINT.length + ' learned';
    hPlate(c, rx, ry, rw, 20, 'row'); c.drawImage(HUI_IC.fire, rx + 4, ry + 3); textS(c, fitText('EMBERKIN', rw - bw - 22), rx + 15, ry + 3, HUI.gold); drawText(c, fitText(s, rw - bw - 22), rx + 15, ry + 11, HUI.dim);
    hBtn(c, rx + rw - bw - 3, ry + 3, bw, 14, 'OPEN', () => hLedger('forge', 'kin'), { tag: 'btn:kin open', say: 'EMBERKIN', tip: [['EMBERKIN', '#ffb04a', HUI_IC.fire], ['a little of your own fire on two legs. wake them, and see what the fire can teach them from the beasts of the country', HUI.paper, null, 1]] }); ry += 22; }
  else { drawText(c, 'a campfire can wake an emberkin', rx + 2, ry + 2, HUI.mute); ry += 12; }
}
// (8.3: smelting, said where people look for iron: what the forge's own work makes of what, how much its hands make now, and
// the way to its card. The numbers are the recipe's and the yard's own: 21-economy.js hRecipe, 90-flow.js hLotDay)
function hSmeltLine(c, x, y, w) {
  const key = hKindOn('forge'); if (!key) return y; const L = HS.lots[key], M = HB.forge.make[0], nm = hNm('forge', L.lv).toLowerCase(), n = hWorkers(key), on = hRecipe(L) === M;
  const ins = Object.keys(M.in).map(r => hResN(M.in[r], r)), day = r => round(hLotDay(L, r));
  const s = 'smelting is ' + (nm.includes("'") ? 'the work of the ' + nm : 'the ' + nm + "'s work") + ': ' + hNameList(ins) + ' make 1 ' + M.out + '. ' + (!on ? 'its hands ' + hRecipe(L).n.toLowerCase() + ' now.' : n ? n + (n > 1 ? ' hands smelt' : ' hand smelts') + ' about ' + day(n) + ' a day.' : 'nobody works it now: each hand would smelt about ' + day(1) + ' a day.');
  const lab = 'OPEN THE ' + nm.toUpperCase(), short = 'OPEN IT', L2 = textHushed(s, HUI.dim) ? [] : wrapText(s, w - 8); L2.forEach((l, i) => drawText(c, l, x + 4, y + i * 9, HUI.dim));
  let by = y + L2.length * 9 + 2; const bl = textW(lab) + 18 <= w - 8 ? lab : short, bw = textW(bl) + 18;
  hBtn(c, x + 4, by, bw, 13, bl, () => hNeedGo('forge'), { tag: 'btn:open forge', tip: L2.length ? [[hNm('forge', L.lv), HUI.gold, HUI_IC.anvil], ['its card: its hands, SMELT IRON, and RAISE', HUI.dim]] : [[s, HUI.paper, HUI_IC.anvil, 1]] });   // (kept plain, the page leaves the words out: they are under the pointer)
  return by + 15;
}
// FORGE & MAGIC: the forge's ARMS, or (once anything of witchcraft is found) one of the grimoire's five parts
function hLedMagicSecs() { return [['arms', 'ARMS', HUI_IC.anvil], ...(hKinPartOn() ? [['kin', 'EMBERKIN', HUI_IC.fire]] : []), ...HGRIM_TABS.map((t, i) => [t.k, t.n, [HWIC.book, HWIC.r2, HWIC.brew, HWIC.lore, HWIC.best][i]])]; }
function hLedForgeTab(c, x, y, w, h) {
  if (HLED.sec.forge === 'kin' && hKinPartOn()) { hLedKin(c, x, y, w, h); return; }
  const i = hGrimAny() ? HGRIM_TABS.findIndex(t => t.k === HLED.sec.forge) : -1;
  if (i < 0) { hLedForge(c, x, y, w, h); return; }
  HGRIM.tab = i; [hGrimSpells, hGrimRunes, hGrimBrews, hGrimLore, hGrimBeasts][i](c, x, y, w, h - 9, HS.witch); hRuneRow(c, x + 2, y + h - 8, w - 4, '#5a2f5a', 3);
}
// the essence, at the right of the parts of FORGE & MAGIC
function hLedEssence(c, x, y, w) {
  const W = HS.witch, m = hEssMax(), s = floor(W.ess) + '/' + m, bw = w - 13 - textW(s);
  c.drawImage(HWIC.ess, x, y + 2); hBar(c, x + 8, y + 4, bw, 3, W.ess / m, '#c58cf2', { dark: '#7a4aa8' }); drawText(c, s, x + w - textW(s), y + 2, '#d8c8f0');
  if (inR(x, y, w, 12)) TOWN.tip = [['ESSENCE  ' + s, '#c58cf2', HWIC.ess], ['what spells are paid in. it fills by itself,', HUI.paper], ['faster after dark, and twice as fast by the old stones', HUI.paper]];
}
// a thing that can be made: its picture and name; its price with what you have of each, red where short (8.3: in the stores'
// pictures, as BUILD has them; in words where it takes finds out of the satchel, or would not fit), or what else stands in
// its way; and MAKE. Returns its height
function hForgeRow(c, x, y, w, o) {
  const off = !!o.why, lab = o.lab || 'MAKE', bw = textW(lab) + 14, tw = w - bw - 22, goods = !o.why || / you have /.test(o.why), pics = goods && !o.rg && hCostW(o.c, 1) <= tw;
  const L = pics ? [] : goods ? hPriceLines(o.c, o.rg, tw) : wrapText(o.why, tw), h = max(20, 12 + L.length * 9);
  hPlate(c, x, y, w, h, 'row'); c.globalAlpha = off ? .5 : 1; c.drawImage(o.ic, x + 4, y + 3); c.globalAlpha = 1;
  textS(c, fitText(o.n, w - bw - 22), x + 15, y + 3, off ? HUI.dim : HUI.gold);
  if (pics) hCostRow(c, o.c, x + 15, y + 11, false, false, true); else if (goods) hPriceDraw(c, L, x + 15, y + 11); else L.forEach((l, i) => drawText(c, l, x + 15, y + 11 + i * 9, HUI.bad));
  const q = !o.make && hOrderOf(o.n), go = o.make || (() => hOrderGear(o));   // (an order at the forge, worked there for a while: 52-works.js)
  if (q) { c.fillStyle = 'rgba(10,7,20,.7)'; c.fillRect(x + 14, y + 10, w - bw - 22, h - 11); hBar(c, x + 15, y + 13, min(60, w - bw - 24), 4, q.b, '#ff9a3d', { shine: 1 }); drawText(c, fitText(hOrderWords(q), w - bw - 90), x + 20 + min(60, w - bw - 24), y + 11, HUI.dim); }
  const tip = [[o.n, HUI.gold, o.ic], ...wrapText(o.d, 200).map(l => [l, HUI.paper]), ...(o.now ? [['you have: ' + o.now.toLowerCase(), HUI.dim]] : [])];
  hBtn(c, x + w - bw - 3, y + 3, bw, 14, q ? 'STOP' : lab, go, { off: off && !q, main: !off && !q, why: q ? '' : o.why, tag: 'btn:make ' + o.n, cost: o.c, tip });
  if (inR(x, y, w - bw - 4, h)) { TOWN.tip = o.why ? [...tip, [o.why, HUI.bad]] : tip; hNeedOn(o.c); }
  return h;
}

// ---------------- QUESTS ----------------
function hLedQuests(c, x, y, w, h, sec) {
  if (sec === 'tiers') { hLedTiers(c, x, y, w, h); return; }   // (45-tiers.js)
  if (sec === 'deeds') { hBookDeeds(c, x, y, w, h); return; }
  if (sec === 'log') { hLedChronicle(c, x, y, w, h); return; }
  if (sec === 'imp') { hLedChronicle(c, x, y, w, h, HS.imp, 'Nothing grave yet: nobody of yours has died, no gate has fallen, no raid has come, and no stronghold is taken.'); return; }   // (6.11: the chronicle's lines that matter most, kept)
  if (sec === 'keys') { hLedKeys(c, x, y, w, h); return; }
  const S = HS, g = hGoal(), two = w >= 380, lw = two ? floor(w * .5) : w, rx = two ? x + lw + 8 : x, rw = two ? w - lw - 8 : w; let ry = y;
  // the task at hand
  { hHead(c, x, y, lw, 'THE TASK AT HAND', HUI.gold); let ly = y + 13;
    if (g) { const tl = wrapText(g.t, lw - 16); tl.forEach(l => { c.drawImage(HUI_IC.star, x + 2, ly); textS(c, l, x + 13, ly, HUI.gold); ly += 10; }); wrapText(hStop(hSentence(g.s)), lw - 6).forEach(l => { drawText(c, l, x + 4, ly, HUI.paper); ly += 9; });
      if (hGoalHint(g)) ly += hQuiet(c, hStop(hSentence(hGoalHint(g))), x + 4, ly, lw - 6, g.lock || g.noroom ? HUI.bad : HUI.dim);   // (kept plain, it is said in the list of what is worth doing, and only there)
      ly = hGoalBarsDraw(c, x + 4, ly + 1, lw - 8, g, HUI.dim) + 1; }   // (5.18: a bar to each thing it counts, never going back: 93-goals.js)
    else drawText(c, 'Nothing is asked of the town now: it is all it can be.', x + 4, ly, HUI.paper);
    // the town's next level
    ly = max(ly + 8, two ? y + 70 : 0); ly = hLedFireRow(c, x, ly, lw, y + h - ly); if (!two) ry = ly + 8;   // (one column: what is worth doing goes on under it)
    // and what the town is to be next (45-tiers.js), where there is room for it
    if (two && S.fire >= 1) hTierBlock(c, x, ly + 6, lw, y + h - ly - 6); }   /* (U.6: what the town is to be, once there is a fire) */
  // worth doing now
  { hHead(c, rx, ry, rw, 'WORTH DOING NOW', HUI.gold); ry += 13; const A = hAdvice();
    if (!A.length) drawText(c, 'All is in hand.', rx + 4, ry, HUI.paper);
    // (6.3: a row as tall as its words: never cut. One with no room left under the others waits for the next look)
    for (const a of A) { const ls = wrapText(a.t, rw - 20), rh = max(19, ls.length * 9 + 2); if (ry + rh + 1 > y + h) break; const over = inR(rx, ry, rw, rh);
      hRow(c, rx, ry, rw, rh, over ? 1 : 0);
      c.drawImage(a.ic, rx + 4, ry + 5); ls.forEach((l, i) => drawText(c, l, rx + 15, ry + (ls.length > 1 ? 1 : 5) + i * 9, a.col || HUI.text));
      if (a.go) { hit(rx, ry, rw, rh, () => { a.go(); sfx('ui'); }, false, 'btn:advice ' + a.id); if (over) TOWN.tip = [[a.t.toUpperCase(), a.col || HUI.gold, a.ic], [a.where || 'click to go to it', HUI.dim]]; }
      ry += rh + 2; } }
}
// the fire's next level: what it costs, what else it needs, and RAISE. Returns the y under it
function hLedFireRow(c, x, y, w, h) {
  const S = HS, N = HFIRE[S.fire + 1]; hHead(c, x, y, w, 'THE FIRE', HUI.ember, 'now ' + hFireLad().slice(6).toLowerCase()); let ly = y + 13;   // (5.8: one of the two ladders, named: FIRE, and TOWN under it)
  if (!N) { drawText(c, 'The Sunhearth: it will never go out now.', x + 4, ly, HUI.gold); return ly + 10; }
  textS(c, 'NEXT, ' + (S.fire + 1) + '/' + (HFIRE.length - 1) + ': ' + N.n, x + 4, ly, HUI.gold); ly += 11;
  ly += hQuiet(c, S.fire + 1 <= 7 ? 'its light claims more land to build on' : 'the light is as wide as it will be: this is for what it means', x + 4, ly, w - 8, HUI.dim, 11);
  ly = hLadNeeds(c, x + 4, ly, w - 8, hFireNeedLines());   // (have/need for each thing it wants, a tick only where it is met: 93-goals.js)
  const first = !S.fire, why = first ? 'strike it at the hearth itself: stand by it and press ' + hKeyE() : hFireWhy(), cw = hCostW(N.c), bw = 52;
  { const tip = [[hFireLad(S.fire + 1), HUI.gold, HUI_IC.fire], ...hFireNeedTip(), ['raised from here, or at the hearth', HUI.dim]]; if (cw + bw + 12 <= w) { hCostRow(c, N.c, x + 4, ly + 4, false); hBtn(c, x + w - bw - 2, ly, bw, 15, 'RAISE', hRaiseFire, { off: !!why, main: !why, icon: HUI_IC.up, why, cost: N.c, tag: 'btn:raise fire', tip }); }
  else { hCostRow(c, N.c, x + 4, ly, false); ly += 11; hBtn(c, x + 4, ly, bw, 15, 'RAISE', hRaiseFire, { off: !!why, main: !why, icon: HUI_IC.up, why, cost: N.c, tag: 'btn:raise fire', tip }); } }
  if (inR(x, y, w, ly + 16 - y)) hNeedOn(N.c);
  return ly + 16;
}
// what would help most now, as a few lines that each lead to where it is done: the first six of them (hAdviceAll has
// every line that holds now, most pressing first)
function hAdvice() { return hAdviceAll().slice(0, 6); }
// (a thing of the forge's, as one would say it in a sentence: a sword and a fire pot are one thing each and take 'a' or
// 'an'; a club and a shield carry theirs in their names; leather, mail, plate and tools take none)
const hArmSay = n => { const s = String(n).toLowerCase(); return /(sword|pot)$/.test(s) ? hNmA(s) : s; };
function hAdviceAll() {
  const S = HS, out = [], has = k => Object.values(S.lots).some(L => L.k === k && L.lv > 0), go = key => () => { if (hPlaceHome()) { closeUI(); TOWN.sel = key; } };
  { const g = hGoal(); if (g && (hGoalHint(g) || g.s)) out.push({ id: 'goal', ic: HUI_IC.star, t: 'Next: ' + g.t.toLowerCase() + (hGoalHint(g) ? '. ' + hSentence(hGoalHint(g)) + '.' : '.'), col: HUI.gold, go: g.build && !g.up && !g.lock ? () => hLedger('build') : null, where: 'BUILD' }); }   // (2.4)
  if (S.fire && S.low) out.push({ id: 'fire', ic: HUI_IC.fire, t: 'The fire burns low: the store has no wood for it.', col: HUI.bad, go: () => hLedger('town', 'stores'), where: 'the stores' });
  if (S.fire && !hFireWhy()) out.push({ id: 'raise', ic: HUI_IC.up, t: 'The fire can be raised to ' + hFireA(S.fire + 1) + '.', col: HUI.gold, go: go('0p'), where: 'the hearth\'s card (at home)' });
  if (S.fire && S.folk.length + S.army.length >= hBeds()) out.push({ id: 'beds', ic: HUI_IC.bed, t: 'Every bed is taken: nobody new will stay. Raise a home.', go: () => hLedger('build'), where: 'BUILD' });
  // (5.16, 5.17: what runs out within a day or so, when, what eats it and what would help; and a night the store can't feed the fire through. 90-flow.js)
  for (const r of ['wood', 'food']) { const R = HEC.warn && HEC.warn[r]; if (R) out.push({ id: r, ic: HICON[r], t: hRunsWords(r, R) + ': ' + R.eats + '. What would help: ' + R.fix + '.', col: HUI.bad, go: r === 'food' ? () => hLedger('build') : () => hLedger('town', 'stores'), where: r === 'food' ? 'BUILD' : 'the stores' }); }
  if (HEC.warn && HEC.warn.fire) out.push({ id: 'night', ic: HUI_IC.fire, t: 'The store can\'t feed the fire tonight: it wants ' + HEC.warn.fire.need + ' wood before dawn.', col: HUI.bad, go: () => hLedger('town', 'stores'), where: 'the stores' });
  { const cap = hCap(), full = HRES.find(r => S.stock[r] >= cap * .95 && cap > 0 && hKnown(r)); if (full) out.push({ id: 'full', ic: HICON[full], t: 'The store is full of ' + full + (has('store') ? ': raise a store, or build another.' : ': build a store, and more of it can be kept.'), go: () => hLedger('build'), where: 'BUILD' }); }
  { const t = hTierLv() + 1, T = HTIER[t]; if (T && t >= 2 && T.need.length - hTierDone(t) === 1) { const N = hTierNeedOf(T.need.find(q => !hTierOk(q))); out.push({ id: 'tier', ic: hTierIc(t), t: 'Hearthhold could be a ' + T.n.toLowerCase() + ': it wants only ' + N.s + '.', col: HUI.gold, go: () => hLedger('quests', 'tiers'), where: 'QUESTS, TOWN' }); } }
  if (hHallLv() && !S.res) out.push({ id: 'council', ic: HUI_IC.flask, t: 'The council sits idle: ' + hCouncilIdle()[2] + '.', col: HUI.gold, go: () => hLedger('upgrades'), where: 'UPGRADES' });   // (5.10: as its card and UPGRADES say it, short of the numbers: 92-people.js)
  { const u = hJobUnworked()[0]; if (u) out.push({ id: 'unworked', ic: HICON[u[0]], t: cap1(hJobName(u[1][0])) + ' has no hands: no ' + u[0] + ' comes in.', col: HUI.bad, go: () => hLedger('town', 'people'), where: 'THE TOWN, PEOPLE' }); }   // (5.4)
  if (S.army.length && [0, 1, 2].some(i => !hDrillWhy(i))) out.push({ id: 'drill', ic: HUI_IC.shield, t: 'A squad can be drilled to think better in a fight.', go: () => hLedger('army', 'squads'), where: 'ARMY' });
  // (6.15: never what is already at the forge: an order given is done, not worth doing again)
  if (hForgeLv() && hArmsList().some(o => !o.why && !hOrderOf(o.n))) { const o = hArmsList().find(q => !q.why && !hOrderOf(q.n)); out.push({ id: 'arms', ic: o.ic, t: 'The forge can make you ' + hArmSay(o.n) + '.', go: () => hLedger('forge'), where: HFORGE_N }); }
  { const R = !has('kennel') && S.fire >= 2 && hCraftKnown('kennel') ? hKindRoom('kennel') : null; if (R && R.tried && !R.n && !S.beasts.length) out.push({ id: 'kennel', ic: HUI_IC.heart, t: 'A kennel would want a 4 by 4 of clear land: ' + R.fix + '.', go: () => hLedger('build'), where: 'BUILD' }); }
  // (6.15: those with no trade, not counting the drafted, who wait at the yard to be trained, nor anyone out of the town;
  // the drafted are a line of their own while TRAIN can take them)
  { const free = S.folk.filter(f => !f.job && !f.draft && !f.out).length, dr = S.folk.filter(f => f.draft && !f.job).length, bar = hKindOn('barracks'), room = S.army.length < hArmyCap(), card = bar ? 'the ' + hNm('barracks', hNmLv('barracks')).toLowerCase() + '\'s card (at home)' : '';
    if (dr && bar && room) out.push({ id: 'drafted', ic: HICON.folk, t: dr + (dr > 1 ? ' wait' : ' waits') + ' at the yard, drafted: TRAIN them before they go back to work.', go: go(bar), where: card });
    else if (free >= 2 && bar && room) out.push({ id: 'idle', ic: HICON.folk, t: free + ' have no trade: train soldiers, or build a yard for them.', go: go(bar), where: card }); }
  for (const key in S.lots) { if (out.length >= 7) break; if (!hUpgradeWhy(key) && S.lots[key].lv > 0) { const L = S.lots[key]; out.push({ id: 'up ' + key, ic: HUI_IC.up, t: 'The ' + hDef(L).n.toLowerCase() + ' can be raised to ' + hNext(L).n.toLowerCase() + '.', go: go(key), where: 'its card (at home)' }); break; } }
  return out;
}
// the chronicle: everything said in the town, newest first, under the day it was said, with the hour. (6.11: a line said
// more than once is counted, "(×16)"; L, none: IMPORTANT draws its own lines the same way)
function hLedChronicle(c, x, y, w, h, L = TOWN.log, none = 'Nothing has happened yet.') {
  const hw = textHushed('afternoon', HUI.mute) ? 0 : textW('afternoon') + 10, on = hw ? 0 : 6, rows = []; hPlate(c, x, y, w, h, 'inset'); let day = -1;   // (the hours unsaid: their column goes to the words, and a line that runs on is set in a little)
  for (const e of L) { if (e.d !== day) { day = e.d; rows.push(['DAY ' + e.d, '', HUI.gold, 1]); } wrapText(e.text + (e.n > 1 ? ' (×' + e.n + ')' : ''), w - hw - on - 14).forEach((l, i) => rows.push([i ? '' : e.h, l, e.col, 0, i ? on : 0])); }
  if (!rows.length) { wrapText(none, w - 16).forEach((l, i) => drawText(c, l, x + 8, y + 6 + i * 9, HUI.paper)); return; }
  const n = max(1, floor((h - 18) / 10)), top = clamp(UI.scroll | 0, 0, max(0, rows.length - n)); UI.scroll = top;
  rows.slice(top, top + n).forEach((r, i) => { const yy = y + 5 + i * 10; if (r[3]) { hHead(c, x + 6, yy, w - 12, r[0], HUI.gold); return; } if (r[0]) drawText(c, r[0], x + 8, yy, HUI.mute); drawText(c, r[1], x + 8 + hw + r[4], yy, r[2] || HUI.text); });
  if (rows.length > n) drawText(c, (top + 1) + ' to ' + min(rows.length, top + n) + ' of ' + rows.length + '  (' + pwheel() + ')', x + 6, y + h - 11, HUI.mute);
}
// a line into the chronicle, under the town's own day (the one the HUD shows: hTownDay) and the hour. (6.11: imp, a death, a
// gate, a raid or a stronghold, goes into HS.imp besides, for QUESTS > IMPORTANT, where the flood of a bad night can't push
// it out)
function hLog(text, col, imp) {
  const C = BALANCE_CONFIG.log, d = hTownDay(), h = hHourWord().toLowerCase(); col = col || '#d8d4e6';
  text = hNumTidy(text); hLogPut(TOWN.log, C.most, text, col, d, h); if (imp && HS && HS.imp) hLogPut(HS.imp, C.keep, text, col, d, h);   /* (6.6: a number in it written raw is rounded) */
}
// its newest lines, as they are saved beside the town (13-saving/1-saving.js), and read back: a list of [day, hour, words,
// colour, how often], whatever else a save may hold passed over
const hLogSave = () => TOWN.log.slice(0, BALANCE_CONFIG.log.saved).map(e => [e.d, e.h, e.text, e.col, e.n | 0]);
function hLogLoad(L) {
  TOWN.log = (Array.isArray(L) ? L : []).filter(q => Array.isArray(q) && typeof q[2] === 'string').slice(0, BALANCE_CONFIG.log.saved)
    .map(q => ({ text: q[2].slice(0, 600), col: typeof q[3] === 'string' ? q[3].slice(0, 9) : '', d: max(1, q[0] | 0), h: String(q[1] || '').slice(0, 12), at: -1e9, n: max(1, q[4] | 0) }));
}
// (6.11: the same line again on the same day, among the newest log.merge lines or within log.gap ticks of the last time,
// is counted on that one, which comes back to the top: "You were carried home. (×16)", not sixteen lines of it)
function hLogPut(L, most, text, col, d, h) {
  const C = BALANCE_CONFIG.log, t = TOWN.t, i = L.findIndex((e, j) => e.text === text && e.d === d && (j < C.merge || t - e.at < C.gap));
  if (i >= 0) { const e = L.splice(i, 1)[0]; e.n = (e.n || 1) + 1; e.h = h; e.at = t; L.unshift(e); return; }
  L.unshift({ text, col, d, h, at: t }); if (L.length > most) L.pop();
}
// every key there is, in one place
// (the rows of the KEYS page, here and in the pause menu (10-interface/6-panel-menus.js pauseKeys): each key by the key
// table's own letter, and what it does. A phone has no keys: its rows are the buttons it shows, 14-main/3-touch.js)
function hLedKeyRows() {
  const L = hKeyLetter;
  if (mobileDevice) return [['WALKING AND FIGHTING', [['STICK', 'walk'], ['RUN', 'held: run'], ['STRIKE', 'strike: the third in a row is heavy'], ['GUARD', 'held: guard'], ['ROLL', 'roll; held in deep water: float'], ['USE', 'use; hold it to work'], ['HEAL', 'a salve'], ['POT', 'throw a fire pot'], ['STONE', 'throw a stone']]],
    ...(togetherOn() ? [['WITH A FRIEND', [['CHAT', 'say something']]]] : []),
    ['THE TOWN', [['BOOK', 'build, the town, the army, the forge, quests'], ['MAP', 'the country, and the war table'], ...(hRealmOn() ? [['FLAG', 'the realm']] : []), ['TOUCH', 'a building: its card'], ['2 FINGERS', 'nearer, or further off']]],
    ['COMMAND', [['ORDERS', 'held: the order wheel. slide to one, let go'], ['EYE', 'look down on the field'], ['MENU', 'the menu']]]];
  return [['WALKING AND FIGHTING', [['W A S D', 'walk'], ['SHIFT', 'run'], ['LEFT MOUSE', 'strike: the third in a row is heavy'], ['RIGHT MOUSE', 'guard'], ['SPACE', 'roll; held in deep water: float'], [L('use'), 'use; hold it to work'], ...(HSPELL_ON ? [[HSPELL_CAP.join(' '), 'the four spells to hand']] : []), [L('salve'), 'a salve'], [L('pot'), 'throw a fire pot'], ['5', 'throw a stone']]],   // (6.5: the key table's own letters)
    // (with a friend in the town: 98-together.js)
    ...(togetherOn() ? [['WITH A FRIEND', [[L('give'), 'hand them what you carry'], [L('call'), 'call them to you'], ['ENTER', 'say something']]]] : []),
    ['THE TOWN', [[L('build'), 'build'], [L('town'), 'the town: stores, and people (' + L('people') + ')'], [L('army'), 'the army'], [L('forge'), HSPELL_ON ? 'forge & magic' : 'the forge'], [L('upgrades'), 'upgrades'], [L('quests'), 'quests'], [L('map'), 'the map (' + L('board') + ' on it: the war table)'], [L('realm'), 'the realm']]],
    ['COMMAND', [[L('orders') + ' (hold)', 'the order wheel'], ['1 2 3, 4, 0', 'a squad, the pack, all'], [L('view'), 'look down on the field'], ['DRAG', 'from above: choose squads in a box'], ['SHIFT CLICK', 'a squad: add it to those chosen'], ['ESC', 'put away, shut, or the menu']]]];
}
function hLedKeys(c, x, y, w, h) {
  const K = hLedKeyRows();
  // (laid out before it is drawn, in the first of these ways that holds every row: one column, on a narrow page; two, the
  // second beginning at THE TOWN; two, the rows running on from the foot of the first to the head of the second; and
  // those two with the rows a little closer. Nothing is left off the foot of a low page while there is a way to hold it.
  // A heading goes with its first row, or not at all. lay: [column, how far down, a heading | a key, what it does])
  const lay = (cols, split, rp, gap) => {
    const cw = floor((w - 8 * (cols - 1)) / cols), out = []; let col = 0, ly = 0, all = true;
    const next = () => { if (col + 1 >= cols) return false; col++; ly = 0; return true; };
    for (const [hd, rows] of K) {
      if (split && hd === 'THE TOWN' && col === 0 && cols > 1) { col = 1; ly = 0; }
      const rh = rows.map(([k, s]) => rp + (hWordWrap(s, cw - textW(k) - 16).length - 1) * 9);
      if (ly + 12 + rh[0] - 1 > h && !next()) { all = false; break; }
      out.push([col, ly, hd]); ly += 12;
      for (let i = 0; i < rows.length && all; i++) { if (ly + rh[i] - 1 > h && !next()) { all = false; break; } out.push([col, ly, rows[i][0], rows[i][1]]); ly += rh[i]; }
      if (!all) break; ly += gap;
    }
    return { cw, out, all };
  };
  let P = null; for (const q of [...(w >= 380 ? [] : [[1, 0, 11, 6]]), ...(w >= 260 ? [[2, 1, 11, 6], [2, 0, 11, 6], [2, 0, 10, 3]] : [])]) { P = lay(...q); if (P.all) break; }
  for (const [col, ly, a, s] of (P || lay(1, 0, 11, 6)).out) {
    const cx = x + col * (P.cw + 8); if (s === undefined) { hHead(c, cx, y + ly, P.cw, a, HUI.gold); continue; }
    const kw = textW(a) + 6; hKeyCap(c, cx + 2, y + ly, a); wrapText(s, P.cw - kw - 10).forEach((l, j) => drawText(c, l, cx + kw + 7, y + ly + 1 + j * 9, HUI.text));   // (6.3: what a key does, whole)
  }
}

// ---------------- the price under the pointer, along the top bar ----------------
// (anything with a price that the pointer is over says so here; the top bar reads it a frame later, and marks under each
// store how much of it the price would take, red where there is not enough)
function hNeedOn(cost) { if (cost) TOWN.needN = cost; }
// (6.6: each -n stands under the bar, below its chip, never on the next row of chips; two that would touch go a line apart)
function hNeedDraw(c, items, one, bh) {
  TOWN.needB = 0; const need = TOWN.need; if (!need) return; const used = [];   // (needB: the foot of the lowest mark, for the plate of a building in hand to stand under: 8-panels.js)
  for (const it of items) {
    if (!it.r) continue; const k = HCOST.indexOf(it.r), n = k < 0 ? 0 : need[k] | 0; if (!n) continue;
    const ok = hStockN(it.r) >= n, cy = it.y, s = '-' + n, w = textW(s) + 5, x = round(it.x + (it.w - w) / 2), col = ok ? HUI.good : HUI.bad;
    let ln = 0; while (used.some(u => u[2] === ln && x < u[1] + 3 && x + w + 3 > u[0])) ln++; used.push([x, x + w, ln]); const y = bh + 1 + ln * 10; TOWN.needB = max(TOWN.needB, y + 10);
    c.fillStyle = col; c.fillRect(it.x - 1, cy - 2, it.w + 2, 1); c.fillRect(it.x - 2, cy - 1, 1, 13); c.fillRect(it.x + it.w + 1, cy - 1, 1, 13);   // (a rim round the chip)
    c.fillStyle = HUI.ink; c.fillRect(x - 1, y, w + 2, 10); c.fillStyle = ok ? '#22331a' : '#4a1a1c'; c.fillRect(x, y + 1, w, 8); drawText(c, s, x + 3, y + 1, col);
  }
}

// ---------------- the dock ----------------
// (along the foot of the screen, right of your own wounds and squads: a button for each tab of the ledger, the war table
// and the realm, each with its key on a cap inside it; where they will not all fit with their names, only their pictures.
// On a phone, four buttons under the map instead: COMMAND, LEDGER, WAR TABLE and REALM)
function hDockItems() {
  const L = hLedTabs().filter(q => hDockShow(q.id)).map(q => ({ id: q.id, n: q.n, title: q.title, key: q.key, ic: q.ic, tip: q.tip, fn: () => hLedger(q.id), hint: hLedHint(q.id), say: q.id === 'forge' ? hForgeWaits() : '', fresh: hDockNew(q.id) }));   // (2.3: a tab is shown once it has something in it: 69-first-hour.js)
  if (hDockShow('map')) L.push({ id: 'map', n: 'MAP', title: 'THE MAP', key: hKeyLetter('map'), ic: HUI_IC.map, tip: 'the country about you, and the day stopped: roads, rivers, the places you know, the task at hand, and what folk say is out there. one tab over' + hKeyAfter('board') + ', the war table: who holds what, and where a squad could be sent without you', fn: hMapToggle, fresh: hDockNew('map') });
  if (hRealmOn()) L.push({ id: 'realm', n: 'REALM', title: 'THE REALM', key: hKeyLetter('realm'), ic: hRIc('banner'), tip: 'the realm beyond the hills: its talk, its roll, the four houses, the market and the other hearths. every warden in it is played by the game', fn: () => hRealmOpen(), realm: 1, fresh: hDockNew('realm') });
  return L;
}
function hDockDraw(c, uw, uh, box) {
  const L = hDockItems(), gap = 2, kw = q => textW(q.key) + 4, lab = q => q.ic.width + 13 + textW(q.n) + kw(q), xl = HUD_M + HUD_COLW + HUD_GAP, xr = uw - 4;
  // (a board of oak, the buttons let into it, the key for each on a cap inside it at its right end: nothing stands over
  // the board's edge. Where the names no longer fit in one row they keep their names in two rows for a while after the
  // dock grew; then pictures with their keys; then, on the narrowest window, pictures alone)
  let wf = 10 + (L.length - 1) * gap, wi = wf; for (const q of L) { wf += lab(q); wi += q.ic.width + 10 + kw(q); } const full = wf <= xr - xl, names = !full && hMsgDockNames() && L.length > 1, keys = full || names || wi <= xr - xl, bw = q => full || names ? lab(q) : q.ic.width + (keys ? 10 + kw(q) : 10);
  const split = names ? ceil(L.length / 2) : L.length, R = names ? [L.slice(0, split), L.slice(split)] : [L], rw = r => { let w = 10 + (r.length - 1) * gap; for (const q of r) w += bw(q); return w; };
  const w = max(...R.map(rw)), rh = 18, h = 3 + R.length * rh, x = round(clamp((uw - w) / 2, xl, max(xl, xr - w))), y = uh - h - HUD_M; hPlate(c, x, y, w, h, 'wood'); box(x, y, w, h); TOWN.dockTop = y;   // (dockTop: the card of what is chosen stands over it: 8-panels.js hCardRect)
  R.forEach((r, ri) => {
    let bx = x + 5; const by = y + 3 + ri * rh;
    for (const q of r) {
      const W = bw(q), tip = [[q.title, HUI.gold, q.ic], ...wrapText(q.tip, 190).map(l => [l, HUI.dim]), ...(q.say ? wrapText(q.say, 190) : []).map(l => [l, HUI.gold]), ['key: ' + q.key, HUI.mute]];
      hBtn(c, bx, by, W, 15, full || names ? q.n : '', q.fn, { flat: 1, left: 1, icon: q.ic, tag: 'btn:dock ' + q.id, tip });
      if (keys) { const k = kw(q), kx = bx + W - k - 3, ky = by + 3; c.fillStyle = 'rgba(0,0,0,.4)'; c.fillRect(kx, ky, k, 9); c.fillStyle = 'rgba(255,236,200,.12)'; c.fillRect(kx, ky, k, 1); drawText(c, q.key, kx + 2, ky + 1, HUI.dim); }
      if (q.hint || (q.fresh && (G.time >> 4) & 1)) { c.fillStyle = HUI.ink; c.fillRect(bx, by, 5, 5); c.fillStyle = q.hint ? HUI.gold : '#fff1a8'; c.fillRect(bx + 1, by + 1, 3, 3); }   // (gold: something can be done there now; pale, blinking: new, not yet opened. In the button's corner)
      if (q.realm && HS.realm.un) { const n = HS.realm.un, s = n > 9 ? '9+' : String(n), nw = textW(s) + 5; c.fillStyle = HUI.ink; c.fillRect(bx - 1, by - 2, nw + 2, 10); c.fillStyle = '#1f7a72'; c.fillRect(bx, by - 1, nw, 8); c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(bx, by - 1, nw, 1); drawText(c, s, bx + 3, by - 1, '#eafffb'); }   // (word in the realm not yet read)
      bx += W + gap;
    }
  });
  return [x, y, w, h];
}
// (a phone held sideways and so low that the one row under the map would end on a thumb's button: by how much. The map
  // gives up that much of its height, and the row keeps its buttons a finger's size: 8-panels.js)
function hDockPhoneOver(x, y, w, xl) {
  const n = (TOWN.cmdv || hCmdAny() ? 1 : 0) + 2 + (hRealmOn() ? 1 : 0), ph = max(20, ceil(touchReach() * 2)), cw = floor(w / 2); if (n < 3 || touchClear(x, y, cw * 2, ceil(n / 2) * ph)) return 0;
  const [x1, cw1] = hDockPhoneRow(x, w, n, xl, ph); return touchRects().reduce((m, b) => b[0] < x1 + cw1 * n && b[0] + b[2] > x1 && b[1] + b[3] > y ? max(m, ceil(y + ph + 2 - b[1])) : m, 0);
}
// (that one row: where it begins, and how wide each of its buttons is. It ends at the map's right edge and runs out to the
// left; where that would take it into the column down the left, which begins after a thumb's pills and is pushed far
// across by a fifth pill, its buttons are as much narrower as keeps it clear of that column, and never less than a
// finger's size. xl: where that column's own plates end. On the smallest phone held sideways, with friends in the town,
// the row of four lay on the squads)
function hDockPhoneRow(x, w, n, xl, ph) { const cw = floor(w / 2), xr = x + cw * 2, cw1 = xl == null ? cw : clamp(floor((xr - xl) / n), min(cw, ph), cw); return [xr - cw1 * n, cw1]; }
// (on a phone: under the map. COMMAND is there once there is somebody to command: a squad, or the pack)
function hDockPhone(c, x, y, w, box, xl) {
  const cmd = TOWN.cmdv, some = cmd || hCmdAny(), B = [...(some ? [[cmd ? 'ON FOOT' : 'COMMAND', () => hCmdView(!TOWN.cmdv), cmd ? HUI_IC.boots : HUI_IC.eye]] : []), ['LEDGER', () => hLedger(HLED.tab), HUI_IC.book], ['WAR TABLE', hTableToggle, HUI_IC.map], ...(hRealmOn() ? [['REALM', () => hRealmOpen(), hRIc('banner'), 1]] : [])];
  // (7.2: two by two under the small map, each a finger's size: BALANCE_CONFIG.touch.min. The picture over a short word)
  const ph = max(20, ceil(touchReach() * 2)); let cw = floor(w / 2);
  // (on a short screen the second row would lie under GUARD and ORDERS: then all of them in one, out to the left of the map)
  const per = touchClear(x, y, cw * 2, ceil(B.length / 2) * ph) ? 2 : B.length, rows = ceil(B.length / per); if (per > 2) [x, cw] = hDockPhoneRow(x, w, per, xl, ph);
  // (on foot it gives way to the big words, a MORNING card or a question that has no other place, its ground kept and
  // marked as such: 8-panels.js hGivesWay. Not in the view from above, where the way back on foot is one of its four)
  if (!cmd && hGivesWay(x, y, cw * per, rows * ph)) { TOWN.hudR.push([x, y, cw * per, rows * ph, 1]); return y + rows * ph; }
  box(x, y, cw * per, rows * ph); TOWN.hudR[TOWN.hudR.length - 1][4] = 1;   // (the box first: what is put down after it is what a press finds)
  hPlate(c, x, y, cw * per, rows * ph, 'hud');   // (one plate under the four, as the map over them has: a thin rule between one and the next)
  c.fillStyle = 'rgba(233,220,192,.12)'; for (let i = 1; i < per; i++) c.fillRect(x + cw * i, y + 4, 1, rows * ph - 7); for (let r = 1; r < rows; r++) c.fillRect(x + 4, y + r * ph, cw * per - 8, 1);
  B.forEach((q, i) => {
    const bx = x + (i % per) * cw, by = y + floor(i / per) * ph;
    hBtn(c, bx + 1, by + 1, cw - 2, ph - 2, '', q[1], { flat: 1, on: q[0] === 'ON FOOT', tag: 'btn:' + q[0] });
    if (q[2]) c.drawImage(q[2], round(bx + cw / 2) - q[2].width, by + round(ph / 2) - q[2].height, q[2].width * 2, q[2].height * 2);   // (its picture alone, twice its size, and no word under it: 63-calm.js)
    if (q[3]) hRealmBadge(c, bx + 1, by + 1, cw - 2, 17, '');
  });
  return y + rows * ph;
}
// COMMAND (TAB), over the squads at the bottom left: down on the field from above, and back on foot. (6.9) From above it
// says the view you are in and the way out of it, as a label should (it said ON FOOT, the view a press would take you to)
function hCmdBtn(c, x, y, box) {
  const cmd = TOWN.cmdv, kv = hKeyLetter('view'), s = cmd ? 'COMMAND VIEW (' + kv + ': on foot)' : 'COMMAND', w = max(HUD_COLW, textW(s) + 26); box(x, y, w, 15);
  hPlate(c, x, y, w, 15, 'hud');   // (a piece of the column like the rest, as wide: the whole of it the button, under its top line)
  hBtn(c, x, y + 1, w, 14, s, () => hCmdView(!TOWN.cmdv), { flat: 1, on: cmd, icon: cmd ? HUI_IC.boots : HUI_IC.eye, key: cmd ? '' : kv, left: 1, tag: 'btn:' + (cmd ? 'ON FOOT' : 'COMMAND'), tip: [[cmd ? 'COMMAND VIEW' : s, HUI.gold, cmd ? HUI_IC.boots : HUI_IC.eye], [cmd ? 'press it, or ' + kv + ', to go back on your own two feet' : 'look down on the field: choose squads, send them, set how they stand. the day slows to a crawl', HUI.dim], ['key: ' + kv, HUI.mute]] });
  return w;
}

// ---------------- the task at hand (top left) ----------------
// (its name and how far along it is, written on a note of parchment under a seal; a press opens QUESTS. What it is for
// comes up under the pointer)
// (a sentence that goes on from 'also: ' begins small, but for a name and what stands in capitals)
const hUncap = s => s.startsWith(HTOWN_N) || /^[A-Z]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1);
function hQuestTrack(c, x, y, w, box, dry) {
  const g = hGoal(); if (!g) return 0; const fold = hFoldOn('quest'), brown = '#6e4e30', kl = !mobileDevice && !fold ? (w >= 150 ? hKeyLetter('quests') + ' quests' : hKeyLetter('quests')) : '', kw = kl ? textW(kl) + 8 : 0;   // (9.2: folded away, hFoldOn, 6-army.js, it is its name on one line and no more)
  // (2.4, 6.3: a goal's name and its hint are never cut: as many lines as they take. Then the bar with one counter a thing it
  // asks for, and, once the first minutes are past, the next thing worth doing: whole, where it fits in alsoMost lines, or not at all)
  const tl = fold ? [fitText(g.t, w - 34)] : wrapText(g.t, w - 24 - kw), hint = !fold && hGoalHint(g) ? wrapText(hSentence(hGoalHint(g)), w - 24) : [], A = !hMsgEarly() ? hAdvice().filter(a => a.id !== 'goal') : [], rl = hRiftCardLine(), al = rl ? wrapText(rl, w - 24) : A.length ? wrapText('also: ' + hUncap(A[0].t), w - 24) : [], also = !fold && al.length <= BALANCE_CONFIG.readable.alsoMost + (rl ? 1 : 0) ? al : [];   // (9.1: an open rift's line comes first: 84-rifts.js)
  const h = 5 + tl.length * 10 + hint.length * 9 + (fold ? 0 : hGoalBarsH(g, w - 26)) + also.length * 9 + 3; if (dry) return h;   // (dry: how high it would stand, and nothing drawn. 8-panels.js)
  box(x, y, w, h); hPlate(c, x, y, w, h, 'parch'); hSeal(c, x + 9, y + 10, 6, HUI_IC.star); let ly = y + 5; tl.forEach(l => { drawText(c, l, x + 19, ly, HUI.inkP); ly += 10; });
  if (kl) { const kx = x + w - kw + 2; c.fillStyle = 'rgba(74,48,26,.2)'; c.fillRect(kx - 2, y + 4, kw - 4, 9); drawText(c, kl, kx, y + 5, brown); }
  hint.forEach(l => { drawText(c, l, x + 19, ly, g.lock || g.noroom ? '#8f2f36' : brown); ly += 9; });
  if (!fold) ly = hGoalBarsDraw(c, x + 19, ly, w - 26, g, brown, HUI.pa[2]);   // (5.18: a bar to each thing it counts, its own counter beside it, never going back: 93-goals.js)
  also.forEach(l => { drawText(c, l, x + 19, ly, rl ? '#5c2f86' : '#8a6a46'); ly += 9; });
  hit(x, y, w, h, () => hLedger('quests', 'now'), false, 'btn:quest'); hFoldMark(c, x + w - 10, fold ? y + 5 : y + h - 10, 'quest', 'btn:quest fold');
  if (inR(x, y, w, h)) TOWN.tip = [[g.t, HUI.gold, HUI_IC.star], ...wrapText(hStop(hSentence(g.s)), 200).map(l => [l, HUI.paper]), ...(g.note ? wrapText(g.note, 200).map(l => [l, HUI.bad]) : []), ...(g.wait ? [['waiting: ' + g.wait.toLowerCase(), HUI.dim]] : []), [(mobileDevice ? 'touch' : 'click, or ' + hKeyLetter('quests')) + ': quests', HUI.mute]];
  return h;
}
