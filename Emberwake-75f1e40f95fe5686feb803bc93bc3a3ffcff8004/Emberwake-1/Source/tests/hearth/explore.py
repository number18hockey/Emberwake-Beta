# The regions' rare things, the rare works, the pack mule and the outposts (game/16-hearth/60-explore.js; its numbers in
# BALANCE_CONFIG.explore). Checked here: the new gatherable things lie in the regions of their kinds, after every node that
# was there before (so a save's gathered nodes keep their numbers); taken, they go into the satchel and the node is spent;
# dire wolves leave pelts, a ruin now and then an old book and a plan, a stronghold's vaults blacksteel and ember-hearts;
# THE TOWN, FINDS shows them and makes the rare works, each of which does what it says (building, health, gathering, the
# night); a pack mule comes with stables, carries more at heel, and E by it sends it home with the load, which reaches the
# store; an outpost raised by a lit waystone sends a cart home each morning, which arrives with that region's goods; and all
# of it is written down and read back with the page.
import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'helpers'))
from hearth import Town

t = Town()
t.step(60); t.grow()
t.js("(() => { HS.nextRaid = 1e9; HS.come = 1e9; G.clock = .3; for (const r of HS.rivals) hTruce(r, 60); for (const r of HRES) HS.stock[r] = 60; G.says = []; G.sayCur = null; })()")
t.step(30)

# ---------------- where they lie ----------------
o = t.js("""(() => { const N = BALANCE_CONFIG.explore.nodes, rare = HC.nodes.filter(n => HNODE[n.k] && HNODE[n.k].reag), old = HC.nodes.filter(n => !(HNODE[n.k] && HNODE[n.k].reag) && !n.near);
  const wrong = rare.filter(n => !(N[HC.regs[n.reg].bio] || []).some(q => q[0] === n.k)).length, kinds = [...new Set(rare.map(n => n.k))].sort();
  return [rare.length, wrong, Math.max(...old.map(n => n.id)) < Math.min(...rare.map(n => n.id)) && HC.nodes.filter(n => n.near).every(n => n.id > Math.max(...rare.map(q => q.id))), kinds, HC.nodes.every((n, i) => n.id === i)]; })()""")
# (the near wreck of the first iron, 93-goals.js hIronMake, came after them, and so is laid after them, for the same reason)
t.check('the rare things lie out in the regions of their kinds', o[0] >= 10 and o[1] == 0 and len(o[3]) >= 4, o)
t.check('placed after every node that was there before, so the old ones keep their numbers', o[2] and o[4], o)
o = t.js("""(() => { const n = HC.nodes.find(q => HNODE[q.k] && HNODE[q.k].reag && !HREAG_K.includes(HNODE[q.k].reag)), D = HNODE[n.k], b0 = HS.witch.bag[D.reag] | 0, p0 = hPackN();
  const more = hNodeTake(n), s = hearthSprite('node', HNODE_LV[n.k], n.seed); return [n.k, (HS.witch.bag[D.reag] | 0) - b0, D.per, hPackN() - p0, HS.nodes[n.id], s.w > 4, HS.mat.got[D.reag]]; })()""")
t.check('taken: into the satchel (not the pack), and the node is spent a load', o[1] == o[2] and o[3] == 0 and o[4][0] == 1 and o[5] and o[6] == o[2], o)

# ---------------- drops, ruins, vaults ----------------
o = t.js("""(() => { const pelt = (HDROP.dire || []).some(q => q[0] === 'pelt'), r = Math.random, b0 = HS.witch.bag.grimoire | 0, p0 = HS.witch.bag.blueprint | 0; Math.random = () => 0;
  hMatRuin({ kind: 'ruin', reg: HC.nodes[0].reg, x: hMid(), y: 184 }); Math.random = r; const got = [], s0 = HS.witch.bag.blacksteel | 0, e0 = HS.witch.bag.emberheart | 0; hMatSpoils(4, got, hMid(), 184);
  const Sp = BALANCE_CONFIG.explore.spoils; return [pelt, (HS.witch.bag.grimoire | 0) - b0, (HS.witch.bag.blueprint | 0) - p0, (HS.witch.bag.blacksteel | 0) - s0, Sp.blacksteel[4], (HS.witch.bag.emberheart | 0) - e0, Sp.emberheart[4], got.length]; })()""")
t.check('dire wolves leave pelts; a ruin, an old book and a plan now and then', o[0] and o[1] == 1 and o[2] == 1, o)
t.check("a great stronghold's vaults: blacksteel and ember-heart crystals, told of with what else it opened", o[3] == o[4] and o[5] == o[6] and o[7] == 1, o)

# ---------------- the rare works ----------------
o = t.js("""(() => { const W = BALANCE_CONFIG.explore.works; for (const k in HREAG) HS.witch.bag[k] = 20; for (const r of HRES) HS.stock[r] = 60;
  hLedger('town', 'finds'); render(1); render(1); const tags = HITS.filter(h => h.tag).map(h => h.tag); closeUI();
  const b0 = hTreeBuildK(), u = HU.cmd; HWD.gkey = ''; hCmdGear(); const hp0 = u.maxhp, g0 = hGatherK(), n0 = hNightMul();
  const ok = ['beams', 'cloak', 'tools', 'lanterns'].map(k => hWorkMake(k)); hCmdGear();
  const twice = hWorkMake('beams');
  return [tags.filter(q => q.startsWith('btn:work ')).length, Object.keys(W).length, ok, +(hTreeBuildK() / b0).toFixed(3), W.beams.build, u.maxhp - hp0, W.cloak.hp, hGatherK() / g0, W.tools.gather, +(hNightMul() / n0).toFixed(3), W.lanterns.night, twice, tags.includes('btn:sec finds')]; })()""")
t.check('THE TOWN, FINDS: what has been found, and a MAKE for the rare works', o[0] >= 6 and o[12], o)
t.check('each work made does what it says: faster building, more health, quicker gathering, lighter nights; and only once', o[2] == [True] * 4 and o[3] == o[4] and o[5] == o[6] and abs(o[7] - o[8]) < 1e-9 and o[9] == o[10] and o[11] is False, o)

# ---------------- the pack mule ----------------
o = t.js("""(() => { HS.lots['4s'] = { k: 'stables', lv: 1, up: 0, b: 0, seed: 5, acc: 0 }; delete HS.ruins['4s']; for (let i = 0; i < 70; i++) tick();
  const m = HS.mule, u = HU.cmd; if (!m) return ['no mule']; m.x = u.x - 10; m.y = u.y + 3; const c1 = hPackCap(); m.st = 'home'; const c0 = hPackCap(); m.st = 'heel'; return [!!m, c1 - c0, BALANCE_CONFIG.explore.mule.carry]; })()""")
t.check('a pack mule comes with the stables, and carries more while it is at heel', o[0] is True and o[1] == o[2], o)
o = t.js("""(() => { const u = HU.cmd, m = HS.mule; u.x = u.px = hMid() + 1400; u.y = u.py = 200; for (let i = 0; i < 5; i++) tick();
  for (const r of HRES) HS.stock[r] = 10; HS.pack.wood = 12; HS.pack.stone = 6; const near = Math.round(Math.hypot(m.x - u.x, m.y - u.y)); hMuleSend(); const st = m.st, packed = hPackN();
  let n = 0; while (m.st !== 'back' && n < 6000) { tick(); n++; } return [near < 60, st, packed, m.st, HS.stock.wood, HS.stock.stone, n, HRES.reduce((a, r) => a + m.load[r], 0)]; })()""")
t.check('E by it out in the country sends it home with the load, and the store has it when it gets there', o[0] and o[1] == 'home' and o[2] == 0 and o[3] == 'back' and o[4] >= 22 and o[5] >= 16 and o[7] == 0, o)

# ---------------- outposts ----------------
o = t.js("""(() => { const s = HC.way.stones[0], O = BALANCE_CONFIG.explore.outpost; HS.way.lit[s.reg] = 1; for (const r of HRES) HS.stock[r] = 60;
  hPostRaise(s); const p = HS.post.list[0]; for (let i = 0; i < 7; i++) tick(); const blk = HC.blocks.some(b => Math.abs((b.x0 + b.x1) / 2 - p.x) < 10 && Math.abs(b.y1 - p.y) < 3);
  for (const r of HRES) HS.stock[r] = 0; const r0 = Math.random; Math.random = () => .99; hPostDay(hTownDay() + 1); Math.random = r0; const q = HS.post.carts[0];
  const bio = HC.regs[p.reg].bio, want = O.cart[bio] || O.cart.vale; if (q) q.t = Math.ceil(hCartLen(p)) - 1; tick();
  const got = Object.keys(want).every(r => HS.stock[r] === want[r]); return [HS.post.list.length, !!q, blk, got, HS.post.carts.length, bio, want]; })()""")
t.check('an outpost raised by a lit waystone, a brazier and a guard post that stand in the way', o[0] == 1 and o[2], o)
t.check("each morning a cart comes down the road from it, with that region's goods", o[1] and o[3] and o[4] == 0, o)
t.js("(() => { const p = HS.post.list[0], u = HU.cmd; u.x = u.px = p.x; u.y = u.py = p.y + 30; TOWN.snap = 1; for (let i = 0; i < 3; i++) tick(); render(1); render(1); })()")

# ---------------- kept ----------------
t.js("(() => { G.dirty = true; saveWorld(true); })()")
t.reload()
o = t.js("(() => [Object.keys(HS.mat.made).sort().join(','), HS.post.list.length, !!HS.mule, HS.witch.bag.pelt | 0, 20 - BALANCE_CONFIG.explore.works.cloak.rg.pelt])()")
t.check('the works made, the outpost and the mule are written down and read back (and the satchel, less what the cloak took)', o[0] == 'beams,cloak,lanterns,tools' and o[1] == 1 and o[2] and o[3] == o[4], o)
t.done()
