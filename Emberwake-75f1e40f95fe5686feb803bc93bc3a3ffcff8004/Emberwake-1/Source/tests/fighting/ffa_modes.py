# The FFA modes use distinct arenas and legal mode-specific kits; Singularity PvP
# pulls in orbs, deals falloff damage and resets its arena, while RandomKit loadouts, upgrades,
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
        await page.wait_for_timeout(1000)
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
          enterArena('TEST', 0, 'ffa-singularity', 'room', 'singularity');
          refreshFoes();
          const p = G.p;
          p.x = 75 * T; p.y = 60 * T - 21; p.face = 1;
          const flatBottomless = tileAt(5, 60) === GRASS && tileAt(5, 61) === AIR && tileAt(5, 8) === AIR && !walls[8 * WW + 5];
          const singularityKit = inv[2] && inv[2].id === 'gravity_singularity' && G.gear.off && G.gear.off.id === 'charged_orb';
          p.face = -1; p.arm = 'charged_orb'; throwArm(p, p.x + 100, p.y);
          const facingThrow = G.projs.length > 0 && G.projs[G.projs.length - 1].vx < 0;
          const orbCount = G.gear.off.n; p.armCd = 0; throwArm(p, p.x + 100, p.y);
          const infiniteOrbs = G.projs.filter(pr => pr.type === 'charged_orb' && pr.owner === p).length === 2 && G.gear.off.n === orbCount;
          G.projs.length = 0; p.armCd = 0; p.face = 1;
          for (const f of G.fighters) if (f.echoBot) f.x = p.x + 450;
          G.sel = 2;
          const centerX = p.x + p.w / 2, centerY = p.y + p.h / 2;
          const placeAtAim = (x, y) => { mouse.wx = x; mouse.wy = y; mouse.lp = true; toolTick(p, playerInput()); mouse.lp = false; };
          const firstX = centerX + 2 * T, secondX = centerX + 3 * T;
          placeAtAim(firstX, centerY);
          const firstManualPlacement = SINGULARITIES.length === 1 && SINGULARITIES[0].x === firstX &&
            SINGULARITIES[0].y === centerY && inv[2].id === 'gravity_singularity' && inv[2].n === 1;
          placeAtAim(secondX, centerY);
          const boundaryX = centerX + 4 * T, boundaryY = centerY - 3 * T;
          placeAtAim(boundaryX, boundaryY);
          const exactReachAndMidair = SINGULARITIES.length === 3 &&
            SINGULARITIES[2].x === boundaryX && SINGULARITIES[2].y === boundaryY &&
            !canStand(Math.floor(boundaryX / T), Math.floor(boundaryY / T) + 1);
          const placed = SINGULARITIES.length === 3;
          const visible = SINGULARITIES.every(s => s.active);
          const beforeRejectedPlacements = SINGULARITIES.length;
          const outsideX = centerX + Math.sqrt((5 * T + .1) ** 2 - (3 * T) ** 2);
          placeAtAim(outsideX, boundaryY);
          const outsideReachRejected = SINGULARITIES.length === beforeRejectedPlacements;
          placeAtAim(5 * T + 4, 60 * T + 4);
          const occupiedBlockRejected = SINGULARITIES.length === beforeRejectedPlacements;
          const actor = G.fighters.find(f => f.echoBot);
          actor.x = centerX - 5 * T - actor.w / 2; actor.y = centerY - actor.h / 2;
          placeAtAim(centerX - 5 * T, centerY);
          const occupiedActorRejected = SINGULARITIES.length === beforeRejectedPlacements;
          actor.x = p.x + 450;
          const placementDebug = {
            count: SINGULARITIES.length, firstManualPlacement, exactReachAndMidair, outsideReachRejected,
            occupiedBlockRejected, occupiedActorRejected, locations: SINGULARITIES.map(s => [s.x, s.y]),
            boundaryDistance: Math.hypot(boundaryX - centerX, boundaryY - centerY),
            targetCell: [Math.floor(boundaryX / T), Math.floor(boundaryY / T)],
            targetTile: tileAt(Math.floor(boundaryX / T), Math.floor(boundaryY / T))
          };
          const infiniteSingularities = firstManualPlacement && exactReachAndMidair && outsideReachRejected &&
            occupiedBlockRejected && occupiedActorRejected && SINGULARITIES.length === 3 && inv[2].n === 1;
          const manualLocations = SINGULARITIES.map(s => [s.x, s.y]);
          SINGULARITIES.length = 0;
          ffaSyncPeerSingularities({ peer: 'peer-test' }, manualLocations);
          const multiSingularitySync = SINGULARITIES.filter(s => s.owner === 'peer-test').length === 3;
          SINGULARITIES.length = 0;
          const singularityBot = G.fighters.find(f => f.echoBot);
          for (const f of G.fighters) if (f.echoBot && f !== singularityBot) f.x = p.x + 450;
          singularityBot.x = p.x + 90; singularityBot.y = p.y; singularityBot.armCd = 0; singularityBot.state = 'normal'; singularityBot.hurtT = 0; singularityBot.ai.retarget = 0; singularityBot.ai.atkCd = 40;
          const originalRandom = Math.random; Math.random = () => 0;
          aiThink(singularityBot);
          const botRejectedOutOfRange = !SINGULARITIES.some(s => s.owner === singularityBot);
          singularityBot.x = p.x + 36;
          aiThink(singularityBot);
          const botPlacedSingularity = SINGULARITIES.some(s => s.owner === singularityBot);
          const botPlacement = SINGULARITIES.find(s => s.owner === singularityBot);
          const botPlacementReach = botRejectedOutOfRange && !!botPlacement &&
            Math.hypot(botPlacement.x - (singularityBot.x + singularityBot.w / 2),
              botPlacement.y - (singularityBot.y + singularityBot.h / 2)) <= 5 * T;
          const botOrbInput = aiThink(singularityBot);
          const botOrbUsed = botOrbInput.armP && throwArm(singularityBot, botOrbInput.wx, botOrbInput.wy) &&
            G.projs.length > 0 && G.projs[G.projs.length - 1].type === 'charged_orb' && G.projs[G.projs.length - 1].vx < 0;
          const singularityBotDebug = { target: singularityBot.ai.tgt === p, placed: botPlacedSingularity, placementReach: botPlacementReach, arm: singularityBot.arm, armP: botOrbInput.armP, cd: singularityBot.armCd, shots: G.projs.length };
          Math.random = originalRandom; G.projs.length = 0; SINGULARITIES.length = 0;
          const pullTarget = { x: 900, y: 460, active: true, owner: p }; SINGULARITIES.push(pullTarget);
          const pulledOrb = { type: 'charged_orb', owner: p, x: 850, y: 460, vx: 0, vy: 0, g: 0, r: 4, life: 100, hits: new Set() };
          tickArm(pulledOrb);
          const attracted = pulledOrb.vx > 0;
          SINGULARITIES.length = 0;
          const blastTarget = { x: 900, y: 460, active: true, owner: p }; SINGULARITIES.push(blastTarget);
          const near = G.fighters.find(f => f.echoBot), far = G.fighters.filter(f => f.echoBot)[1];
          p.x = blastTarget.x + 7; p.y = blastTarget.y - 20; p.hp = 100; p.inv = 0; p.iDodge = 0;
          near.x = blastTarget.x + 8; near.y = blastTarget.y - 20; near.hp = 100; near.inv = 0; near.iDodge = 0;
          far.x = blastTarget.x + 72; far.y = blastTarget.y - 20; far.hp = 100; far.inv = 0; far.iDodge = 0;
          const nearV = Math.hypot(near.vx, near.vy), farV = Math.hypot(far.vx, far.vy);
          const blastOrb = { type: 'charged_orb', owner: p, x: blastTarget.x - T + 1, y: blastTarget.y, vx: 0, vy: 0, g: 0, r: 4, life: 100, hits: new Set() };
          tickArm(blastOrb);
          const detonated = !SINGULARITIES.includes(blastTarget);
          const falloff = p.hp < 100 && near.hp < 100 && far.hp < 100 && near.hp < far.hp;
          const knockbackFalloff = Math.hypot(near.vx, near.vy) > nearV && Math.hypot(far.vx, far.vy) > farV && Math.hypot(near.vx, near.vy) > Math.hypot(far.vx, far.vy);
          const survivalItems = ['gravity_singularity', 'charged_orb', 'shield', 'charged_dash'].every(id =>
            !!IT[id] && RECIPES.some(r => r.out === id) &&
            (id !== 'shield' && id !== 'charged_orb' || IT[id].offhand));
          const baseline = tileAt(5, 5);
          setTile(5, 5, DIRT); for (const key of ['drops', 'projs', 'smokes', 'parts', 'nums', 'trails', 'ghosts', 'fires', 'stuck', 'falling', 'felled', 'rubble']) G[key].push({});
          SINGULARITIES.push({ x: 400, y: 400, active: true });
          const resetN = FFA.resetN; FFA.resetAt = Date.now() - 1; ffaTick();
          const reset = FFA.resetN === resetN + 1 && FFA.resetAt > Date.now() &&
            SINGULARITIES.length === 0 && tileAt(5, 5) === baseline &&
            ['drops', 'projs', 'smokes', 'nums', 'trails', 'ghosts', 'fires', 'stuck', 'falling', 'felled', 'rubble'].every(key => !G[key].length) &&
            !G.parts.some(p => p && Object.keys(p).length === 0) &&
            G.fighters.every(f => f.remote || f.inv > 0);
          const resetInterval = FFA.resetAt - Date.now() <= FFA_SINGULARITY_RESET_MS && FFA.resetAt - Date.now() > FFA_SINGULARITY_RESET_MS - 1000;
          enterArena('TEST', 0, 'ffa-axe', 'room', 'axe');
          refreshFoes();
          const axePlayer = G.p, axeEnemy = G.fighters.find(f => f.echoBot);
          const actualOffhandKit = G.gear.off && G.gear.off.id === 'shield' && axeEnemy.offhand === 'shield';
          const remoteShield = newFighter(0, 0, { remote: true, peer: 'shield-peer-test', snaps: [], wid: 'iron_battleaxe' });
          netApply(remoteShield, { n: 'REMOTE', x: 10, y: 10, w: 'iron_battleaxe', fm: 'axe', of: 'shield', sb: 1, sd: 0 });
          const remoteOffhandSync = remoteShield.offhand === 'shield' && remoteShield.shieldBlocking;
          netApply(remoteShield, { n: 'REMOTE', x: 10, y: 10, w: 'iron_battleaxe', fm: 'axe', of: '', sb: 1, sd: 0 });
          const remoteCannotBlockWithoutShield = remoteShield.offhand === null && !remoteShield.shieldBlocking;
          let localPresence = null; const savedRoom = NET.R;
          NET.R = { connected: () => true, presence: state => { localPresence = state; return Promise.resolve(); } };
          netSend(); NET.R = savedRoom;
          const localOffhandSync = localPresence && localPresence.of === 'shield';
          for (const f of G.fighters) if (f.echoBot && f !== axeEnemy) f.x = axePlayer.x + 450;
          axeEnemy.x = axePlayer.x + 8; axeEnemy.y = axePlayer.y; axeEnemy.state = 'normal'; axeEnemy.hurtT = 0; axeEnemy.ai.retarget = 0; axeEnemy.ai.atkCd = 0; axeEnemy.arms = [];
          axePlayer.atk = { phase: 0, W: { len: 20 }, m: { reach: 1 } }; axePlayer.face = 1; axePlayer.y = 60 * T - 21; axeEnemy.y = axePlayer.y; axePlayer.onGround = true; keys.KeyR = true; tickFighter(axePlayer, playerInput());
          const axeRBlocks = axePlayer.shieldBlocking;
          const axeRandom = Math.random; Math.random = () => 0;
          const axeBotInput = aiThink(axeEnemy);
          Math.random = axeRandom;
          const botBlocksAndPunishes = axeBotInput.block && axeBotInput.rp;
          const axeBotDebug = { target: axeEnemy.ai.tgt === axePlayer, block: axeBotInput.block, heavy: axeBotInput.rp, x: axeEnemy.x, targetX: axePlayer.x };
          axeEnemy.shieldDisabled = 1; axeEnemy.shieldNeedsRelease = true;
          const botBlockedDuringDisable = aiThink(axeEnemy).block;
          axeEnemy.shieldDisabled = 0;
          const botBlockedBeforeRelease = aiThink(axeEnemy).block;
          axePlayer.atk = null; aiThink(axeEnemy);
          const botReleaseCleared = !axeEnemy.shieldNeedsRelease;
          axePlayer.atk = { phase: 0, W: { len: 20 }, m: { reach: 1 } };
          const botBlocksAfterRelease = aiThink(axeEnemy).block;
          const botShieldRearm = !botBlockedDuringDisable && !botBlockedBeforeRelease && botReleaseCleared && botBlocksAfterRelease;
          axePlayer.atk = null; axePlayer.shieldBlocking = false;
          axePlayer.x = 75 * T; axePlayer.face = 1; axePlayer.hp = 100; axePlayer.inv = 0; axePlayer.iDodge = 0; axePlayer.stam = 100;
          hurtFighter(axePlayer, 20, axePlayer.x + 20, { pvp: true, by: axeEnemy, melee: true });
          const axeShieldDisabled = axePlayer.shieldDisabled === 180 && !axePlayer.shieldBlocking && axePlayer.shieldNeedsRelease && axePlayer.hp > 80;
          keys.KeyR = false; tickFighter(axePlayer, playerInput());
          enterArena('TEST', 0, 'ffa-shield', 'room', 'shield');
          const shieldPlayer = G.p, attacker = G.fighters.find(f => f.echoBot);
          const swordShieldOffhand = G.gear.off && G.gear.off.id === 'shield' && attacker.offhand === 'shield';
          shieldPlayer.x = 75 * T; shieldPlayer.y = 60 * T - 21; shieldPlayer.onGround = true; shieldPlayer.face = 1; shieldPlayer.hp = 100; shieldPlayer.inv = 0; shieldPlayer.iDodge = 0; shieldPlayer.stam = 100; keys.KeyR = false;
          hurtFighter(shieldPlayer, 20, shieldPlayer.x + 20, { pvp: true, by: attacker, heavy: false });
          const lightKeepsShield = shieldPlayer.shieldDisabled === 0;
          const passiveShieldNoBlock = shieldPlayer.stam === 100 && shieldPlayer.riposte === 0;
          keys.KeyR = true; tickFighter(shieldPlayer, playerInput());
          const shieldHeldR = shieldPlayer.shieldBlocking;
          keys.KeyR = false; tickFighter(shieldPlayer, playerInput());
          const shieldReleasedR = !shieldPlayer.shieldBlocking;
          shieldPlayer.hp = 100; shieldPlayer.inv = 0; shieldPlayer.iDodge = 0;
          keys.KeyR = true; tickFighter(shieldPlayer, playerInput());
          hurtFighter(shieldPlayer, 20, shieldPlayer.x + 20, { pvp: true, by: attacker, heavy: true });
          const heavyBreaksShield = shieldPlayer.shieldDisabled === 60 && shieldPlayer.shieldNeedsRelease;
          shieldPlayer.riposte = 0; const disabledStamina = shieldPlayer.stam;
          hurtFighter(shieldPlayer, 20, shieldPlayer.x + 20, { pvp: true, by: attacker, heavy: false });
          const disabledShieldDoesNotBlock = shieldPlayer.stam === disabledStamina && shieldPlayer.riposte === 0;
          for (let i = 0; i < 20; i++) tickFighter(shieldPlayer, playerInput());
          keys.KeyR = false; tickFighter(shieldPlayer, playerInput());
          keys.KeyR = true; tickFighter(shieldPlayer, playerInput());
          for (let i = 0; i < 38; i++) tickFighter(shieldPlayer, playerInput());
          const heldThroughDisable = !shieldPlayer.shieldBlocking && shieldPlayer.shieldDisabled === 0;
          keys.KeyR = false; tickFighter(shieldPlayer, playerInput());
          const releasedAfterDisable = !shieldPlayer.shieldBlocking && !shieldPlayer.shieldNeedsRelease;
          keys.KeyR = true; tickFighter(shieldPlayer, playerInput());
          const reheldAfterDisable = shieldPlayer.shieldBlocking;
          shieldPlayer.shieldDisabled = 0; shieldPlayer.shieldNeedsRelease = false; shieldPlayer.hp = 100; shieldPlayer.inv = 0; shieldPlayer.iDodge = 0; shieldPlayer.stam = 100; shieldPlayer.riposte = 0;
          hurtFighter(shieldPlayer, 20, shieldPlayer.x + 20, { pvp: true, by: attacker, heavy: false });
          const frontDamage = 100 - shieldPlayer.hp, frontGuarded = shieldPlayer.riposte > 0 && shieldPlayer.stam === 88;
          shieldPlayer.hp = 100; shieldPlayer.inv = 0; shieldPlayer.iDodge = 0; shieldPlayer.stam = 100;
          hurtFighter(shieldPlayer, 20, shieldPlayer.x - 20, { pvp: true, by: attacker });
          const backDamage = 100 - shieldPlayer.hp, backUnblocked = shieldPlayer.stam === 100;
          keys.KeyR = false;
          const swordShieldBot = G.fighters.find(f => f.echoBot);
          for (const f of G.fighters) if (f.echoBot && f !== swordShieldBot) f.x = shieldPlayer.x + 450;
          swordShieldBot.x = shieldPlayer.x + 8; swordShieldBot.y = shieldPlayer.y; swordShieldBot.state = 'normal'; swordShieldBot.hurtT = 0; swordShieldBot.shieldDisabled = 0; swordShieldBot.arms = []; swordShieldBot.ai.retarget = 100; swordShieldBot.ai.tgt = shieldPlayer; swordShieldBot.ai.atkCd = 0; swordShieldBot.ai.think = 0; swordShieldBot.ai.plan = null; swordShieldBot.ai.hold = 0;
          refreshFoes(); shieldPlayer.shieldBlocking = false;
          const shieldRandom = Math.random; Math.random = () => .9;
          const shieldBotLight = Object.assign({}, aiThink(swordShieldBot));
          swordShieldBot.ai.atkCd = 0; swordShieldBot.ai.think = 0; shieldPlayer.shieldBlocking = true;
          const shieldBotHeavy = Object.assign({}, aiThink(swordShieldBot));
          Math.random = shieldRandom;
          const shieldBotTactics = !shieldBotLight.rp && shieldBotLight.lp && shieldBotHeavy.rp;
          const shieldBotDebug = { target: swordShieldBot.ai.tgt === shieldPlayer, light: [shieldBotLight.lp, shieldBotLight.rp], heavy: [shieldBotHeavy.lp, shieldBotHeavy.rp], blocking: shieldPlayer.shieldBlocking, distance: Math.abs(swordShieldBot.x - shieldPlayer.x), cooldown: swordShieldBot.ai.atkCd, state: swordShieldBot.state, plan: swordShieldBot.ai.plan };
          enterArena('TEST', 0, 'ffa-mace', 'room', 'mace');
          refreshFoes();
          const macePlayer = G.p, startX = macePlayer.x;
          macePlayer.arm = 'charged_dash'; macePlayer.face = 1; macePlayer.onGround = true; macePlayer.hurtT = 0; macePlayer.state = 'normal'; macePlayer.vx = 0; macePlayer.vy = 0;
          const dashUsed = throwArm(macePlayer, macePlayer.x + 100, macePlayer.y);
          for (let i = 0; i < 20; i++) tickFighter(macePlayer, { md: 0, jumpP: false, jumpH: false, down: false, l: false, r: false, lp: false, rp: false, dodgeP: false, wx: 0, wy: 0, faceAim: false });
          const dashDistance = macePlayer.x - startX;
          const maceBot = G.fighters.find(f => f.echoBot);
          for (const f of G.fighters) if (f.echoBot && f !== maceBot) f.x = macePlayer.x + 500;
          maceBot.x = macePlayer.x + 100; maceBot.y = macePlayer.y; maceBot.armCd = 0; maceBot.vx = 0; maceBot.vy = 0; maceBot.state = 'normal'; maceBot.hurtT = 0; maceBot.ai.retarget = 0;
          const maceBotInput = aiThink(maceBot), botDashes = maceBotInput.armP && maceBot.arm === 'charged_dash';
          const maceBotDebug = { target: maceBot.ai.tgt === macePlayer, arm: maceBot.arm, armP: maceBotInput.armP, x: maceBot.x, targetX: macePlayer.x };
          const maceScaling = maceMomentumMul({ vx: 0, vy: 0 }) < maceMomentumMul({ vx: 5.2, vy: -4 }) &&
            maceMomentumMul({ vx: 100, vy: 100 }) === 2.35;
          FFA.active = false; WORLD.arena = false; WORLD.mode = 0; SINGULARITIES.length = 0;
          G.gear.off = null; inv = new Array(INV_N).fill(null); inv[0] = { id: 'charged_orb', n: 1 };
          const orbRequiresOffhand = !armsOwned(G.p).includes('charged_orb');
          G.gear.off = { id: 'charged_orb', n: 1 };
          const orbOffhandUsable = armsOwned(G.p).includes('charged_orb');
          G.p.arm = 'charged_orb'; G.p.armCd = 0; G.p.hurtT = 0; G.p.state = 'normal'; G.projs.length = 0;
          G.p.arm = 'shuriken'; pressed.KeyR = true;
          const survivalOrbRInput = playerInput().armP && G.p.arm === 'charged_orb';
          pressed.KeyR = false;
          throwArm(G.p, G.p.x + 100, G.p.y);
          const survivalOrbConsumed = G.gear.off === null && G.projs.some(pr => pr.type === 'charged_orb');
          inv = new Array(INV_N).fill(null); inv[0] = { id: 'gravity_singularity', n: 1 }; G.sel = 0;
          G.p.x = 5 * T + 4 - 3 * T - G.p.w / 2; G.p.y = 59 * T + 4 - G.p.h / 2;
          mouse.wx = 5 * T + 4; mouse.wy = 59 * T + 4;
          useUtil(IT.gravity_singularity, 5, 59, true);
          const survivalPlacement = SINGULARITIES.length === 1 && SINGULARITIES[0].survive && countItem('gravity_singularity') === 0;
          SINGULARITIES.length = 0;
          netSingularityIn({ f: null }, { id: 'survival-test', o: 'remote', x: 5 * T + 4, y: 59 * T + 4, remove: 0 });
          const networkPlaced = SINGULARITIES.length === 1 && SINGULARITIES[0].survive && SINGULARITIES[0].network;
          netSingularityIn({ f: null }, { id: 'survival-test', remove: 1, blast: 0 });
          const networkRemoved = SINGULARITIES.length === 0;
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
          return { records, distinctMaps: new Set(records.map(r => r.map)).size, placed, visible, facingThrow, singularityKit, firstManualPlacement, exactReachAndMidair, outsideReachRejected, occupiedBlockRejected, occupiedActorRejected, placementDebug, infiniteSingularities, multiSingularitySync, infiniteOrbs, botPlacedSingularity, botPlacementReach, botOrbUsed, singularityBotDebug, attracted, detonated, falloff, knockbackFalloff, flatBottomless, survivalItems, orbRequiresOffhand, orbOffhandUsable, survivalOrbRInput, survivalOrbConsumed, survivalPlacement, networkPlaced, networkRemoved, reset, resetInterval, actualOffhandKit, remoteOffhandSync, remoteCannotBlockWithoutShield, localOffhandSync, swordShieldOffhand, axeShieldDisabled, axeRBlocks, botBlocksAndPunishes, botShieldRearm, axeBotDebug, lightKeepsShield, heavyBreaksShield, disabledShieldDoesNotBlock, passiveShieldNoBlock, shieldHeldR, shieldReleasedR, heldThroughDisable, releasedAfterDisable, reheldAfterDisable, shieldBotTactics, shieldBotDebug, dashUsed, dashDistance, botDashes, maceBotDebug, maceScaling, randomLoadouts: seen.size, progression: FFA_MODES.every(m => ffaModeStats(m.id).matches > 0), frontDamage, backDamage, frontGuarded, backUnblocked, randomKit, modeName, upgraded, buildSpot, buildProbe, built, buildTracked, destroyed, protectedBuild, timedReset, deathReset };
        }""")
        await page.evaluate("""() => {
          enterArena('TEST', 0, 'ffa-axe', 'room', 'axe');
          G.p.shieldDisabled = 0; G.p.shieldNeedsRelease = false; G.p.state = 'normal';
          UI.open = null; G.dialog = null; G.cine = null;
        }""")
        await page.keyboard.down('r')
        await page.wait_for_timeout(60)
        actualRDown = await page.evaluate("keys.KeyR && G.p.shieldBlocking")
        await page.keyboard.up('r')
        await page.wait_for_timeout(60)
        actualRUp = await page.evaluate("!keys.KeyR && !G.p.shieldBlocking")
        result['actualKeyboardShield'] = actualRDown and actualRUp
        for label, passed in [
            ('all ten modes use separate maps', result['distinctMaps'] == 10),
            ('all ten modes start with three bots and legal kits', all(r['bots'] == 3 and r['legal'] and r['botLegal'] for r in result['records'])),
            ('each mode records its own progression', result['progression']),
            ('Singularity PvP uses a flat, bottomless field', result['flatBottomless']),
            ('Singularity PvP places singularities at the crosshair, including unsupported midair at five-block reach', result['placed'] and result['visible'] and result['exactReachAndMidair']),
            ('Singularity PvP provides a selected Gravity Singularity and offhand Charged Orb', result['singularityKit']),
            ('Gravity Singularities place at exact aim coordinates, reject over-range and occupied targets, and remain infinite', result['firstManualPlacement'] and result['infiniteSingularities'] and result['outsideReachRejected'] and result['occupiedBlockRejected'] and result['occupiedActorRejected']),
            ('Multiple Gravity Singularities synchronize in multiplayer', result['multiSingularitySync']),
            ('Charged Orbs launch in the facing direction', result['facingThrow']),
            ('Singularity PvP throws repeated Charged Orbs without consuming the offhand item', result['infiniteOrbs']),
            ('bots obey the five-block Singularity range and aim Charged Orbs at placements', result['botPlacementReach'] and result['botOrbUsed']),
            ('Charged Orbs are attracted and trigger distance-scaled damage and knockback', result['attracted'] and result['detonated'] and result['falloff'] and result['knockbackFalloff']),
            ('Singularity arena resets every three minutes and clears temporary entities', result['reset'] and result['resetInterval']),
            ('new items have Survival recipes and Gravity Singularities place in Survival', result['survivalItems'] and result['survivalPlacement']),
            ('Charged Orbs are usable only from the offhand in Survival', result['orbRequiresOffhand'] and result['orbOffhandUsable']),
            ('R throws the offhand Charged Orb and consumes it in Survival', result['survivalOrbRInput'] and result['survivalOrbConsumed']),
            ('Survival singularities synchronize and are removed across co-op peers', result['networkPlaced'] and result['networkRemoved']),
            ('Axe hits disable shields for three seconds', result['axeShieldDisabled']),
            ('Axe and Sword-and-Shield kits equip real offhand Shields and synchronize that slot', result['actualOffhandKit'] and result['swordShieldOffhand'] and result['remoteOffhandSync'] and result['remoteCannotBlockWithoutShield'] and result['localOffhandSync']),
            ('Axe bots block wind-ups and use heavy attacks against blocking opponents', result['botBlocksAndPunishes']),
            ('Bots respect shield disable and rearm only after the threat ends', result['botShieldRearm']),
            ('Sword light hits preserve shields and heavy hits disable them for one second', result['lightKeepsShield'] and result['heavyBreaksShield']),
            ('Shields require held R, release immediately, and require a fresh press after disable', result['passiveShieldNoBlock'] and result['shieldHeldR'] and result['shieldReleasedR'] and result['disabledShieldDoesNotBlock'] and result['heldThroughDisable'] and result['releasedAfterDisable'] and result['reheldAfterDisable'] and result['axeRBlocks']),
            ('Actual R keydown and keyup control shield blocking', result['actualKeyboardShield']),
            ('Sword-and-Shield bots reserve heavy attacks for blocking opponents', result['shieldBotTactics']),
            ('Charged Dash builds momentum over roughly five blocks', result['dashUsed'] and result['dashDistance'] >= 68),
            ('Mace bots use Charged Dash to build momentum', result['botDashes']),
            ('Mace damage scales with velocity and is capped', result['maceScaling']),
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
        if not result['infiniteSingularities'] or not result['multiSingularitySync']:
            print('Singularity placement diagnostics:', result.get('placementDebug'), {'multiSync': result.get('multiSingularitySync')})
        if not result['shieldBotTactics']:
            print('Sword-and-Shield bot diagnostics:', result.get('shieldBotDebug'))
        if not result['botPlacedSingularity'] or not result['botOrbUsed']:
            print('Singularity bot diagnostics:', result['singularityBotDebug'])
        if not result['botBlocksAndPunishes']:
            print('Axe bot diagnostics:', result['axeBotDebug'])
        if not result['botDashes']:
            print('Mace bot diagnostics:', result['maceBotDebug'])
        illegal = [(r['id'], r['legal'], r['botLegal']) for r in result['records'] if not r['legal'] or not r['botLegal']]
        if illegal:
            print('Modes with illegal kits:', illegal)
        if errors:
            print('PAGE ERRORS:', errors[:5])
        await browser.close()
        if errors or result['distinctMaps'] != 10 or not all(r['bots'] == 3 and r['legal'] and r['botLegal'] for r in result['records']) or not result['progression'] or not all(result[k] for k in ('placed', 'visible', 'facingThrow', 'singularityKit', 'firstManualPlacement', 'exactReachAndMidair', 'outsideReachRejected', 'occupiedBlockRejected', 'occupiedActorRejected', 'infiniteSingularities', 'multiSingularitySync', 'infiniteOrbs', 'botPlacedSingularity', 'botPlacementReach', 'botOrbUsed', 'attracted', 'detonated', 'falloff', 'knockbackFalloff', 'flatBottomless', 'survivalItems', 'orbRequiresOffhand', 'orbOffhandUsable', 'survivalOrbRInput', 'survivalOrbConsumed', 'survivalPlacement', 'networkPlaced', 'networkRemoved', 'reset', 'resetInterval', 'actualOffhandKit', 'remoteOffhandSync', 'remoteCannotBlockWithoutShield', 'localOffhandSync', 'swordShieldOffhand', 'axeShieldDisabled', 'axeRBlocks', 'botBlocksAndPunishes', 'botShieldRearm', 'lightKeepsShield', 'heavyBreaksShield', 'disabledShieldDoesNotBlock', 'passiveShieldNoBlock', 'shieldHeldR', 'shieldReleasedR', 'heldThroughDisable', 'releasedAfterDisable', 'reheldAfterDisable', 'actualKeyboardShield', 'shieldBotTactics', 'dashUsed', 'botDashes', 'maceScaling', 'frontGuarded', 'backUnblocked', 'randomKit', 'upgraded', 'built', 'buildTracked', 'destroyed', 'protectedBuild', 'timedReset', 'deathReset')) or result['dashDistance'] < 68 or result['modeName'] != 'RANDOMKIT FFA' or result['frontDamage'] >= result['backDamage'] or result['randomLoadouts'] < 2:
            raise SystemExit(1)

asyncio.run(main())
