// ============================================================
//  THE HEARTH: account sign-in, a two-choice town menu, and the player's saved private town.
// ============================================================
function hearthFresh() { createWorld({ name: 'Hearthhold', seed: '', size: 1, shape: 0, mode: 0, skin: G.skin | 0, hearth: 1 }); }
async function hearthOpen(meta, remoteData) {
  G.state = 'loading'; G.loadMsg = 'Waking ' + (meta.name || 'Hearthhold') + '...'; hBlazeLight(!!meta.id && meta.id === WORLD.id); let data = null;   // (the fire that burns until you stand in the town, and not for long if you stood in this same one a moment ago: 99-blaze.js)
  try { data = remoteData || await loadWorldData(meta.id); } catch (e) { data = null; }
  if (!data) { worldUnopened(meta); return; }   // (its save could not be read: said, on YOUR TOWNS, and nothing is written over it. It opened as a new town without a word)
  if (ONLINE.role === 'visitor') {
    if (data.town && data.town.cmd && isFinite(data.town.cmd.x) && isFinite(data.town.cmd.y)) {
      data = Object.assign({}, data, { town: Object.assign({}, data.town, {
        cmd: Object.assign({}, data.town.cmd, { x: data.town.cmd.x + 16, y: data.town.cmd.y + 8 })
      }) });
    }
  }
  Object.assign(WORLD, { id: data.id, name: data.name, seed: data.seed | 0, size: clamp(data.size | 0, 0, 2), shape: clamp(data.shape | 0, 0, 2), mode: 0, arena: false, hearth: 1 });
  G.skin = clamp(data.skin | 0, 0, SKINS.length - 1); accountSaveProfile(); startWorld(data);
  onlineUpdatePlayers();
}
function hearthBoot() {
  onlineHide();
  // (nobody signs in on the way in: the towns kept on this device with no account are the ones the title's ENTER THE
  // HEARTH opens. accountBoot left the list empty for a sign-in that no longer comes, and the town saved last time would
  // be passed over for a new one, and then dropped from the list by the new one's first save)
  if (!ACCOUNT.active) { SAVE.list = readLocalIndex(); sortWorlds(); }
}
hearthIcons(); hArmyLooks(); hRaidLooks(); hSiteLooks(); hWitchLooks(); hTownLifeLooks(); hToolLooks(); hHeartLooks();
hearthBoot();
