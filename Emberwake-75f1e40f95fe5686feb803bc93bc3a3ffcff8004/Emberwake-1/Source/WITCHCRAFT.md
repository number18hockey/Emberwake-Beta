# Witchcraft, the warband and the wild: how it is built

> **Switched off.** The game is kept simple now: `HSPELL_ON` in `game/16-hearth/28-witch.js` is false, so no spell,
> brew or grimoire is learned, cast or shown, and spells kept in an older town are let go when it is opened. The rest
> of this page says how the witchcraft was built, should it come back. The warband and the wild below still stand.

The Hearth (`game/16-hearth`) already has a town, a warden on foot, squads with orders, beasts, places, raids and a
realm. This work goes into that game rather than beside it: the warden becomes a hedge-witch as well as a fighter,
the country fills with older and stranger things, and the squads you lead fight smarter alongside you.
Every system hangs off the Hearth's own machinery through one-line hooks, so the rest of the game is unchanged.

## Modules (new files)

| File | What it is |
| --- | --- |
| `28-witch.js` | Essence (mana), the twelve spells in three paths, casting on Z X C V, cooldowns, telegraphed zones on the ground, statuses (hex, burn, chill, chant, ward), summons, and the damage hook every blow passes through. Saved as `HS.witch`. |
| `29-runes.js` | Reagents dropped by creatures, the eight runes (carved onto your blade and armour, or onto the army's), the cauldron's brews and inks, and two masterwork pieces at the forge that need creature drops. |
| `30-bestiary.js` | New creatures: dire wolves, bog wraiths, forest spirits, cultists, coven witches, corrupted knights, bone golems, and three minibosses (the Hollow Baron, Mother Gristle, the Barrow King). Their looks, minds, weaknesses, loot, binding, the night's new spawns, and the bestiary record. |
| `31-wild-places.js` | The hand-placed wild: standing stones, rune obelisks, witch huts, crypts, ruined watchtowers, burned camps, ritual clearings, crossroads shrines, a guarded reliquary and hidden caches. What each does, who guards it, the lore fragments found there, and how each is drawn. |
| `32-fog.js` | Fog of war: a grid of 64 px cells over the whole country, cleared as you walk (further with the night-eye draught, or a hawk at your shoulder), by your soldiers, from a watchtower, and a region at a time by scouts from the war table. Drawn over the world as a pale fog, and over every map as black ink with an uneven edge, repainted only where something new was seen (thinned once the council knows cartography); saved as a bitset. |
| `33-witch-air.js` | Atmosphere: mist banks, fireflies, wisps (one marks each hidden cache after dark), drifting ash and embers, lantern-bearers in every squad after dark (chosen in the tick, not the draw: enemy archers aim at a lantern), glowing runes and status marks. |
| `34-grimoire.js` | The interface: the grimoire's five pages (spells, runes, brews, lore, bestiary), which the ledger shows in FORGE & MAGIC (F, `35-ledger.js`), the spell strip over your vitals, and the boss bar. |

## Hooks into existing files

| File | Hook |
| --- | --- |
| `1-hearth.js` | `hearthNew` gets `witch: hWitchBlank()`; `hearthLoad` calls `hWitchLoad`; `hearthSave` adds `witch`; `hearthBegin` calls `hWitchBegin`; `hearthTick` calls `hWitchTick`. |
| `12-units.js` | `hHit` passes the wound through `hWitchDmg` (hex, chant, ward, runes, weaknesses); `hUnitTick` lets `hWitchDodge` step a unit out of a telegraphed zone; projectiles with `K.spell` land and are drawn by the witch code. |
| `16-squads.js` | `hPick` adds `hWitchPick`: focus the cursed, the stunned and casters, and peel whoever is on your archers, medics or you. |
| `15-warden.js` | `hCmdBrain` reads the spell keys (`hWitchKeys`); `hNearScan` asks `hWildNear` and `hBindNear`. |
| `14-view.js` | Wild places and their lights join the frame (`hWildList`), lantern-bearers' lights (`hWitchLights`), telegraphs on the ground (`hWitchMarks`), mist under the night (`hAirUnder`), fireflies, statuses and the fog over it (`hAirOver`, `hWitchOver`, `hFogDraw`). |
| `10-country.js` | `hCountryMake` calls `hWildMake` (its own random stream, after everything else, so the rest of the country is exactly as before); trees and trodden ground take the wild places in; `hBlocksBuild` adds their stones. Region kinds get new names. |
| `13-figures.js` | `hFigure` draws custom rigs (`HRIG`) for wraiths, spirits and golems. |
| `8-panels.js` | The spell strip sits over the vitals, the boss bar under the top bar, the corner map shows the fog and found places, and the forge lists the masterworks. |
| `35-ledger.js` | FORGE & MAGIC (F) takes the grimoire's five pages as parts of its own once anything of witchcraft is found, with the essence beside them; `hGrimOpen` opens it there. |
| `99-boot.js` | `hWitchLooks()` makes the new figures' looks. |

## Save

`HS.witch` (all optional on load; an old save gets a fresh one):
`ess` essence, `max` extra essence from rites, `known` spells, `slot` the four spell keys, `runes` known runes,
`rune {w, a}` on your own gear, `arun {w, a}` on the army's, `bag` reagents, `brews`, `mw {w, a}` masterworks,
`lore` fragments found, `seen` the bestiary, `fam` a bound familiar, `wild` what has been done at each wild place,
`fog` the explored cells (base64), `told` one-time words.

What a place gives a moment after it is done (a great one's spell and rune, the crossroads' rune) waits in a queue that
is not saved. If the world is shut before it fires, `hWildOwed` gives it when the world opens again: whatever a done
place still owes that is not yet known.

## Spells (12)

- **Hexes & curses**: Withering Hex (a cursed foe takes more and is struck first), Dread (a telegraphed circle of terror),
  Blood Leech (drain a foe, mend yourself), Bane of Rot (lingering rot ground).
- **Arcane & elements**: Ember Bolt (fire, burns), Rime Nova (a ring of frost that slows), Thundercall (a telegraphed
  strike that stuns), Wall of Flame (a burning patch they will not cross).
- **Witchcraft & rituals**: Call the Familiar (your bound beast, or a raven), War Chant (the warband hits harder and holds),
  Raise the Fallen (the dead get up and fight for you a while), Hedge Ward (a circle where yours take less and mend).

Found at: the hearth when it is first lit, standing stones at night, a crossroads bargain, crypts, witch huts,
watchtowers, a ritual clearing, the three minibosses, and two inks brewed at a cauldron.

## Tactical AI

- Squads already form lines, kite with bows, set pikes, rest the hurt, keep medics back and fall back on order.
- New: every unit steps out of a telegraphed zone that will hurt it (the drilled more surely); squads focus the cursed,
  the stunned and casters, and melee peels whoever is attacking your archers, medics or you.
- Creatures: dire wolves wait unseen in the trees and howl for more; cultists keep their distance, curse and call
  reinforcements with a horn; coven witches blight the ground, send crows and blink away; golems telegraph a slam;
  knights come at a charge behind shields; bosses change at half strength.

## Phases

1. Witchcraft core (essence, spells, zones, statuses, damage hook, keys, save).
2. Atmosphere and fog of war.
3. Tactical AI (dodge, focus, peel) and lantern-bearers.
4. Runes, reagents, brews, masterworks.
5. Bestiary, binding and summoning, minibosses.
6. Wild places, lore and secrets; region names.
7. The grimoire and the HUD.
8. Tests (`tests/hearth/witchcraft.py`, `tests/hearth/wild.py`), the guide, a full run of the suite.
