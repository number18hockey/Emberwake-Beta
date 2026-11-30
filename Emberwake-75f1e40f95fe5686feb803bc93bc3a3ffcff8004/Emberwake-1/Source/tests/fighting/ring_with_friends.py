# A private RandomKit FFA match with friends by game code, from the plain HTML file (no claude.ai room):
# loadouts, building, upgrades, arena resets and combat synchronize, and leaving ends it cleanly for the friend.
import asyncio, sys, io, os, time
from playwright.async_api import async_playwright
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from where import GAME_URL, shot
from broker import Broker
from PIL import Image
ARGS = ['--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows']
PORT = 18852
async def main():
    Broker(PORT).start(); await asyncio.sleep(.3)
    pw = await async_playwright().start(); browser = await pw.chromium.launch(headless=True, args=ARGS); errs = []; ok = True
    def check(name, cond, info=''):
        nonlocal ok; ok = ok and bool(cond); print(('PASS ' if cond else 'FAIL ') + name, info)
    async def page(name):
        ctx = await browser.new_context(viewport={'width': 960, 'height': 540})
        await ctx.add_init_script("window.EW_BROKERS = ['ws://127.0.0.1:%d/mqtt'];" % PORT); pg = await ctx.new_page()
        pg.on('pageerror', lambda e: errs.append(name + ' PAGEERROR: ' + str(e)))
        pg.on('console', lambda m: errs.append(name + ' ' + m.type + ': ' + m.text) if m.type == 'error' else None)
        await pg.goto(GAME_URL); await pg.wait_for_timeout(700); return ctx, pg
    async def wait(pg, js, ms=15000):
        for i in range(ms // 100):
            if await pg.evaluate(js): return True
            await pg.wait_for_timeout(100)
        return False
    ctxA, A = await page('HOST'); ctxB, B = await page('FRIEND')
    check('the claude.ai room is not here (plain file)', not await A.evaluate("!!NET.room"))
    # the host lights a ring from the ring screen's button
    await A.evaluate("FORM.nick = 'ALPHA'; G.state = 'ring';"); await A.wait_for_timeout(300)
    await A.evaluate("coopReset(); enterArena('ALPHA', 0, 'friends', 'rtc', 'random');")
    check('the host is in its ring', await wait(A, "WORLD.arena && G.state === 'play' && NET.via === 'rtc'", 5000))
    check('the host starts RandomKit FFA', await wait(A, "FFA.mode === 'random' && inv[0] && FFA_START_WEAPONS.includes(inv[0].id)", 3000))
    check('the host has a game code', await wait(A, "!!COOP.gcode && sigReady()", 10000)); code = await A.evaluate("COOP.gcode")
    # the friend joins with it
    await B.evaluate("FORM.nick = 'BRAVO'; G.state = 'join';"); await B.evaluate("sigJoin(%r)" % code)
    check('the friend lands in the ring', await wait(B, "WORLD.arena && G.state === 'play' && NET.via === 'rtc' && NET.peers.size === 1", 25000))
    check('the host sees the friend', await wait(A, "NET.peers.size === 1 && [...NET.peers.values()][0].name === 'BRAVO'", 8000))
    check('both fighters receive RandomKit equipment', await wait(B, "FFA.mode === 'random' && inv[0] && FFA_START_WEAPONS.includes(inv[0].id) && inv[1] && inv[1].id === 'stone_hammer' && inv[2] && inv[2].id === 'brick' && GEAR_SLOTS.every(s => G.gear[s])", 5000))
    check('the echoes stepped aside', await wait(A, "!G.fighters.some(f => f.echoBot)", 5000) and await wait(B, "!G.fighters.some(f => f.echoBot)", 5000))
    spot = await A.evaluate("""(() => {
      for (let y = 10; y < WH - 8; y++) for (let x = 10; x < WW - 10; x++) {
        if (tileAt(x, y) !== AIR || placeHit(x, y) || ARENA_SPAWNS.some(([sx, sy]) => hypot(x - sx, y - sy) < 4) || supPreview(x, y, IT.brick.tile) <= 0) continue;
        const base = tileAt(x, y);
        if (tryPlace(IT.brick, x, y)) return [x, y, base];
      }
      return null;
    })()""")
    check('the host can build a supported block', bool(spot), spot)
    if spot:
        x, y, base = spot
        check('the friend sees the placed block', await wait(B, "tileAt(%d, %d) === BRICK" % (x, y), 5000))
        await A.evaluate("breakAt(%d, %d, { noYield: true, quiet: true })" % (x, y))
        check('block destruction synchronizes', await wait(B, "tileAt(%d, %d) === %d" % (x, y, base), 5000))
        built_again = await A.evaluate("tryPlace(IT.brick, %d, %d)" % (x, y))
        check('the block can be rebuilt after destruction', built_again)
    # both move; each sees the other where they really are
    await A.evaluate("(() => { const p = G.p; p.x = p.px = 60 * T; p.y = p.py = 20 * T; p.vx = p.vy = 0; })()")
    await B.evaluate("(() => { const p = G.p; p.x = p.px = 66 * T; p.y = p.py = 20 * T; p.vx = p.vy = 0; })()")
    await A.wait_for_timeout(1500)
    ax = await A.evaluate("G.p.x"); bx = await B.evaluate("G.p.x")
    seenB = await A.evaluate("[...NET.peers.values()][0].x"); seenA = await B.evaluate("[...NET.peers.values()][0].x")
    check('each sees the other where they stand', abs(seenB - bx) < 12 and abs(seenA - ax) < 12, (round(ax), round(seenA), round(bx), round(seenB)))
    # a blow from the host lands on the friend
    hp0 = await B.evaluate("G.p.hp")
    await A.evaluate("(() => { const f = [...NET.peers.values()][0]; strike(G.p, f, 18, 2, -1, {}); })()")
    await wait(B, "G.p.hp < %d" % hp0, 4000); hp1 = await B.evaluate("G.p.hp")
    check('a blow lands across the line', hp1 < hp0, (hp0, hp1))
    # a takedown counts for the host
    for k in range(12):
        if await B.evaluate("G.p.dead"): break
        await A.evaluate("(() => { const f = [...NET.peers.values()][0]; if (f && !f.dead) strike(G.p, f, 30, 2, -1, {}); })()"); await A.wait_for_timeout(450)
    await A.wait_for_timeout(1500)
    k = await A.evaluate("G.p.kills"); d = await B.evaluate("G.p.deaths")
    upgrade = await A.evaluate("({ weapon: inv[0].id, streak: G.p.ffaStreak, count: ffaModeStats('random').upgrades })")
    check('the takedown counts and awards a tracked upgrade', k >= 1 and d >= 1 and upgrade['streak'] >= 1 and upgrade['count'] >= 1, (k, d, upgrade))
    if spot:
        remote_weapon = await B.evaluate("[...NET.peers.values()][0].wid")
        check('the upgraded weapon synchronizes to the friend', remote_weapon == upgrade['weapon'], remote_weapon)
    await A.evaluate("FFA.resetAt = Date.now() - 1; ffaTick()")
    check('the host restores the arena on reset', await wait(A, "FFA.resetN === 1 && tileAt(%d, %d) === FFA.baseTiles[%d * WW + %d]" % (x, y, y, x), 3000) if spot else await wait(A, "FFA.resetN === 1", 3000))
    reset_seen = await wait(B, "FFA.resetN === 1 && FFA.resetAt - Date.now() > 290000", 7000)
    host_reset_state = await A.evaluate("({ resetN: FFA.resetN, left: FFA.resetAt - Date.now(), role: COOP.role })")
    reset_state = await B.evaluate("({ mode: FFA.mode, resetN: FFA.resetN, left: FFA.resetAt - Date.now(), builds: FFA.builds.size, via: NET.via, role: COOP.role, peers: [...NET.peers.values()].map(f => [f.peer, f.name]) })")
    check('the friend receives the shared reset and countdown', reset_seen, {'host': host_reset_state, 'friend': reset_state})
    check('the host keeps life progression after the reset', await A.evaluate("G.p.ffaStreak === %d && inv[0].id === %r" % (upgrade['streak'], upgrade['weapon'])))
    im = Image.open(io.BytesIO(await B.screenshot())); im.save(shot('ring_friends.png'))
    # the host leaves: the friend is told and goes back to the join screen
    await A.evaluate("quitToTitle()")
    check('the friend hears the host left', await wait(B, "G.state === 'join' && !WORLD.arena", 20000), await B.evaluate("[G.state, COOP.err]"))
    print('errors:', errs[:6])
    await ctxA.close(); await ctxB.close(); await browser.close(); await pw.stop(); print('ALL PASS' if ok else 'SOME FAILED')
asyncio.run(main())
