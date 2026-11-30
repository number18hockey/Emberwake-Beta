# The FFA modes use distinct arenas and legal mode-specific kits; Crystal PvP
# places, detonates and resets its arena, while RandomKit loadouts, upgrades,
# building and timed arena resets work.
import asyncio, os, sys
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from where import GAME_URL

ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']

async def main():
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(headless=True, args=ARGS)
        page = await browser.new_page(viewport={'width': 960, 'height': 540})
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda message: errors.append(message.text) if message.type == 'error' else None)
        await page.goto(GAME_URL)
        await page.wait_for_timeout(500)
        await page.evaluate("G.state = 'ring'")
        await page.wait_for_timeout(200)
        result = await page.evaluate("""() => {
          const records = [];
          for (const mode of FFA_MODES) {
            enterArena('TEST', 0, 'ffa-' + mode.id, 'room', mode.id);
            const allowed = ffaWeaponIds(mode.id), loadout = inv.filter(x => x && IT[x.id] && IT[x.id].type === 'weapon').map(x => x.id);
            records.push({
              id: mode.id, bots: G.fighters.filter(f => f.echoBot).length,
              legal: loadout.length > 0 && loadout.every(id => allowed.includes(id)),
              botLegal: G.fighters.filter(f => f.echoBot).every(f => allowed.includes(f.wid)),
              matches: ffaModeStats(mode.id).matches,
              map: tiles.join(',')
            });
          }
          enterArena('TEST', 0, 'ffa-crystal', 'room', 'crystal');
          const p = G.p;
          p.x = 75 * T; p.y = 60 * T - 21; p.face = 1;
          pressed.KeyF = true; FFA.crystalCd = 0; ffaCrystalAction();
          const placed = FFA.crystals.length === 1;
          const crystal = FFA.crystals[0];
          const visible = !!crystal && tileAt(crystal.tx, crystal.surface - 3) === CRYSTAL;
          FFA.crystalCd = 0; ffaCrystalAction();
          const detonated = FFA.crystals.length === 0;
          const restored = !!crystal && crystal.cells.every(([x, y, old]) => tileAt(x, y) === old);
          const baseline = tileAt(5, 5);
          setTile(5, 5, CRYSTAL); for (const key of ['drops', 'projs', 'smokes', 'parts', 'nums', 'trails', 'ghosts', 'fires', 'stuck', 'falling', 'felled', 'rubble']) G[key].push({});
          const resetN = FFA.resetN; FFA.resetAt = Date.now() - 1; ffaTick();
          const reset = FFA.resetN === resetN + 1 && FFA.resetAt > Date.now() &&
            FFA.crystals.length === 0 && tileAt(5, 5) === baseline &&
            ['drops', 'projs', 'smokes', 'nums', 'trails', 'ghosts', 'fires', 'stuck', 'falling', 'felled', 'rubble'].every(key => !G[key].length) &&
            !G.parts.some(p => p && Object.keys(p).length === 0) &&
            G.fighters.every(f => f.remote || f.inv > 0);
          enterArena('TEST', 0, 'ffa-shield', 'room', 'shield');
          const shieldPlayer = G.p, attacker = G.fighters.find(f => f.echoBot);
          shieldPlayer.x = 75 * T; shieldPlayer.face = 1; shieldPlayer.hp = 100; shieldPlayer.inv = 0; shieldPlayer.iDodge = 0; shieldPlayer.stam = 100;
          keys.KeyG = true; hurtFighter(shieldPlayer, 20, shieldPlayer.x + 20, { pvp: true, by: attacker });
          const frontDamage = 100 - shieldPlayer.hp, frontGuarded = shieldPlayer.riposte > 0 && shieldPlayer.stam === 88;
          shieldPlayer.hp = 100; shieldPlayer.inv = 0; shieldPlayer.iDodge = 0; shieldPlayer.stam = 100;
          hurtFighter(shieldPlayer, 20, shieldPlayer.x - 20, { pvp: true, by: attacker });
          const backDamage = 100 - shieldPlayer.hp, backUnblocked = shieldPlayer.stam === 100;
          keys.KeyG = false;
          enterArena('TEST', 0, 'ffa-random', 'room', 'random');
          const seen = new Set();
          for (let i = 0; i < 24; i++) { ffaEquip(G.p); seen.add(inv[0] && inv[0].id); }
          const randomKit = inv[0] && FFA_START_WEAPONS.includes(inv[0].id) &&
            inv[1] && inv[1].id === 'stone_hammer' && inv[2] && inv[2].id === 'brick' && inv[2].n === 100 &&
            GEAR_SLOTS.every(slot => G.gear[slot] && IT[G.gear[slot].id] && IT[G.gear[slot].id].type === 'armor');
          const modeName = ffaMode('random').name;
          const beforeUpgrade = inv[0] && inv[0].id;
          ffaRecord('kill'); ffaGrantUpgrade(G.p);
          const upgraded = inv[0] && inv[0].id !== beforeUpgrade && G.p.ffaStreak === 1 && ffaModeStats('random').upgrades === 1;
          const buildSpot = (() => {
            for (let y = 10; y < WH - 8; y++) for (let x = 10; x < WW - 10; x++) {
              if (tileAt(x, y) !== AIR || ARENA_SPAWNS.some(([sx, sy]) => hypot(x - sx, y - sy) < 4) || placeHit(x, y)) continue;
              if (supPreview(x, y, IT.brick.tile) > 0) return [x, y];
            }
            return null;
          })();
          const buildProbe = buildSpot && { item: [IT.brick.type, IT.brick.tile, IT.brick.cost], count: countItem('brick'),
            inBounds: inW(buildSpot[0], buildSpot[1]), current: tileAt(buildSpot[0], buildSpot[1]),
            ground: TP[IT.brick.tile].ground, solid: TP[IT.brick.tile].solid, web: isWeb(IT.brick.tile), support: canStand(buildSpot[0], buildSpot[1] + 1),
            near: [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [solidAt(buildSpot[0] + dx, buildSpot[1] + dy), platAt(buildSpot[0] + dx, buildSpot[1] + dy)]),
            placeHit: placeHit(buildSpot[0], buildSpot[1]), resetting: FFA.resetting, builds: FFA.builds.size,
            arena: WORLD.arena, active: FFA.active, mode: FFA.mode,
            resetBlocked: FFA.resetting || buildSpot[0] < 5 || buildSpot[0] >= WW - 5 || buildSpot[1] < 8 || buildSpot[1] >= WH - 5 ||
              ARENA_SPAWNS.some(([sx, sy]) => hypot(buildSpot[0] - sx, buildSpot[1] - sy) < 4) };
          const built = !!buildSpot && tryPlace(IT.brick, buildSpot[0], buildSpot[1]);
          if (buildProbe) Object.assign(buildProbe, { after: tileAt(buildSpot[0], buildSpot[1]), bricksAfter: countItem('brick'), placedFlag: G.flags.placed_brick });
          const buildTracked = built && FFA.builds.has(buildSpot[1] * WW + buildSpot[0]);
          const destroyed = built && (breakAt(buildSpot[0], buildSpot[1], { noYield: true, quiet: true }), tileAt(buildSpot[0], buildSpot[1]) === AIR);
          const remote = newFighter(0, 0, { name: 'REMOTE', remote: true, peer: 'remote-test', wid: 'iron_sword' });
          remote.x = 17 * T; remote.y = 31 * T; remote.ffaStreak = 4;
          G.fighters.push(remote);
          const remoteBefore = [remote.x, remote.y, remote.wid, remote.ffaStreak];
          const resetAtStart = FFA.resetAt;
          const weaponBeforeArenaReset = inv[0].id, streakBeforeArenaReset = G.p.ffaStreak;
          FFA.resetAt = Date.now() - 1; ffaTick();
          const timedReset = FFA.resetN === 1 && FFA.resetAt - Date.now() <= FFA_RESET_MS &&
            FFA.resetAt - Date.now() > FFA_RESET_MS - 1000 && FFA.builds.size === 0 &&
            inv[0].id === weaponBeforeArenaReset && G.p.ffaStreak === streakBeforeArenaReset &&
            remote.x === remoteBefore[0] && remote.y === remoteBefore[1] && remote.wid === remoteBefore[2] && remote.ffaStreak === remoteBefore[3];
          G.fighters = G.fighters.filter(f => f !== remote);
          const protectedBuild = !tryPlace(IT.brick, ARENA_SPAWNS[0][0], ARENA_SPAWNS[0][1]);
          ffaRecord('death'); arenaRespawn(G.p);
          const deathReset = G.p.ffaStreak === 0 && FFA_START_WEAPONS.includes(inv[0].id) &&
            inv[2] && inv[2].id === 'brick' && inv[2].n === 100 &&
            GEAR_SLOTS.every(slot => G.gear[slot] && IT[G.gear[slot].id] && IT[G.gear[slot].id].type === 'armor');
          return { records, distinctMaps: new Set(records.map(r => r.map)).size, placed, visible, detonated, restored, reset, randomLoadouts: seen.size, progression: FFA_MODES.every(m => ffaModeStats(m.id).matches > 0), frontDamage, backDamage, frontGuarded, backUnblocked, randomKit, modeName, upgraded, buildSpot, buildProbe, built, buildTracked, destroyed, protectedBuild, timedReset, deathReset };
        }""")
        for label, passed in [
            ('all ten modes use separate maps', result['distinctMaps'] == 10),
            ('all ten modes start with three bots and legal kits', all(r['bots'] == 3 and r['legal'] and r['botLegal'] for r in result['records'])),
            ('each mode records its own progression', result['progression']),
            ('Crystal PvP places and displays a crystal', result['placed'] and result['visible']),
            ('Crystal PvP detonates and restores placed blocks', result['detonated'] and result['restored']),
            ('Crystal PvP reset restores the arena, clears entities, and respawns fighters', result['reset']),
            ('Shield & Sword blocks attacks from the front and opens a riposte', result['frontGuarded'] and result['frontDamage'] < result['backDamage']),
            ('RandomKit is distinctly named and starts with mid-tier weapons, armor and building blocks', result['modeName'] == 'RANDOMKIT FFA' and result['randomKit']),
            ('random loadouts change across respawns', result['randomLoadouts'] > 1),
            ('kills award randomized weapon upgrades and track upgrade stats', result['upgraded']),
            ('players can build, destroy placed blocks, and arena spawns are protected', result['built'] and result['buildTracked'] and result['destroyed'] and result['protectedBuild']),
            ('timed arena reset clears builds, preserves live progress and leaves remote fighters alone', result['timedReset']),
            ('death resets progression and restores a fresh competitive loadout', result['deathReset']),
        ]:
            print(('PASS ' if passed else 'FAIL ') + label)
        if not result['built'] or not result['buildTracked']:
            print('RandomKit build diagnostics:', {'spot': result.get('buildSpot'), 'probe': result.get('buildProbe'), 'built': result['built'], 'tracked': result['buildTracked']})
        illegal = [(r['id'], r['legal'], r['botLegal']) for r in result['records'] if not r['legal'] or not r['botLegal']]
        if illegal:
            print('Modes with illegal kits:', illegal)
        if errors:
            print('PAGE ERRORS:', errors[:5])
        await browser.close()
        if errors or result['distinctMaps'] != 10 or not all(r['bots'] == 3 and r['legal'] and r['botLegal'] for r in result['records']) or not result['progression'] or not all(result[k] for k in ('placed', 'visible', 'detonated', 'restored', 'reset', 'frontGuarded', 'backUnblocked', 'randomKit', 'upgraded', 'built', 'buildTracked', 'destroyed', 'protectedBuild', 'timedReset', 'deathReset')) or result['modeName'] != 'RANDOMKIT FFA' or result['frontDamage'] >= result['backDamage'] or result['randomLoadouts'] < 2:
            raise SystemExit(1)

asyncio.run(main())
