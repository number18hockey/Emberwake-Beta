// ============================================================
//  THE HEARTH: how the game opens.
//  The game opens straight on your town: no sign-in board, no home page. The town is kept on this device under a
//  profile of its own ('hearth'), like any other world, and is opened again each time; the first time there is
//  none, so one is made. Everything the game was before is still here: add ?classic to the page's address and it
//  opens the old way, on the sign-in board, with the home page, the Wilds and the arenas behind it.
// ============================================================
const HEARTH_CLASSIC = /[?&#]classic\b/.test(location.search + location.hash);
function hearthFresh() { createWorld({ name: 'Hearthhold', seed: '', size: 1, shape: 0, mode: 0, skin: G.skin | 0, hearth: 1 }); }
async function hearthOpen(meta) {
  G.state = 'loading'; G.loadMsg = 'Waking ' + (meta.name || 'Hearthhold') + '...'; let data = null;
  try { data = await loadWorldData(meta.id); } catch (e) { data = null; }
  if (!data) { hearthFresh(); return; }   // (its save could not be read: a new town, and the old one keeps its place in the list)
  Object.assign(WORLD, { id: data.id, name: data.name, seed: data.seed | 0, size: clamp(data.size | 0, 0, 2), shape: clamp(data.shape | 0, 0, 2), mode: 0, arena: false, hearth: 1 });
  G.skin = clamp(data.skin | 0, 0, SKINS.length - 1); accountSaveProfile(); startWorld(data);
}
function hearthBoot() {
  let p = ACCOUNT.profiles.find(v => v.id === 'hearth');
  if (!p) { p = { id: 'hearth', name: 'Warden', skin: 0, hat: 0, trail: 0 }; ACCOUNT.profiles.push(p); writeAccountProfiles(); }
  // (which account the sign-in board last saw is its own business: the Hearth leaves that note as it found it)
  const last = LS.get('ew2.last'); if (!accountSwitch('hearth')) return false;
  if (last && last !== 'hearth') LS.set('ew2.last', last); else if (!last) LS.del('ew2.last');
  UI.focus = null;
  const meta = SAVE.list.find(m => m && m.hearth);
  if (meta) hearthOpen(meta); else hearthFresh();
  return true;
}
hearthIcons(); hArmyLooks(); hRaidLooks(); hSiteLooks(); hWitchLooks();
if (!HEARTH_CLASSIC) hearthBoot();
