// ============================================================
//  GAME CODES: the simple way to play together.
//  The game that has a world open shows its code, like K7P2QXM4RD. A friend types it
//  into JOIN A FRIEND. The two games find each other by posting short
//  sealed notes to public message boards (MQTT brokers on the internet,
//  or on claude.ai the page's own live room), swap the few lines a
//  direct connection needs, and from then on talk to each other directly.
//  When a network won't allow a direct link, the games keep talking
//  through the boards instead (the relay, 3-relay.js).
//  The notes are sealed with a key made from the code: without the code
//  nobody can read them or even find them.
// ============================================================
// several boards at once, so one being down or blocked doesn't matter. Three
// listen on port 443 (the web's own port), which school and office networks allow.
const SIG_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
  'wss://mqtt.eclipseprojects.io:443/mqtt',
  { u: 'wss://public.cloud.shiftr.io:443', user: 'public', pass: 'public' },
  'wss://test.mosquitto.org:8081/mqtt',
  { u: 'wss://demo.tbmq.io:443/mqtt', user: 'demo' }
];
const SIG_ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SIG = { code: '', role: '', topic: '', rid: '', key: null, conns: [], room: null, unsubs: [], seen: new Set(), on: null, out: [], startT: 0, sayT: 0, myId: '', host: null, offer: '', offerT: 0, answered: false, guests: new Map(), stage: '', ok: false, err: '' };

// ---------------- SHA-256, and sealing notes with it ----------------
const SHA_K = new Uint32Array([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
function sha256(m) {
  const ror = (x, n) => (x >>> n) | (x << (32 - n)), l = m.length, nb = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(nb); b.set(m); b[l] = 0x80;
  const dv = new DataView(b.buffer); dv.setUint32(nb - 4, (l * 8) >>> 0); dv.setUint32(nb - 8, Math.floor(l / 536870912));
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]), w = new Uint32Array(64);
  for (let o = 0; o < nb; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (ror(a, 7) ^ ror(a, 18) ^ (a >>> 3)) + w[i - 7] + (ror(c, 17) ^ ror(c, 19) ^ (c >>> 10))) >>> 0; }
    let a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
    for (let i = 0; i < 64; i++) { const t1 = (h + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & f) ^ (~e & g)) + SHA_K[i] + w[i]) >>> 0, t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & bb) ^ (a & c) ^ (bb & c))) >>> 0; h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = bb; bb = a; a = (t1 + t2) >>> 0; }
    H[0] += a; H[1] += bb; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  const out = new Uint8Array(32), od = new DataView(out.buffer); for (let i = 0; i < 8; i++) od.setUint32(i * 4, H[i]); return out;
}
const sigCat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), u = new Uint8Array(n); let o = 0; for (const x of a) { u.set(x, o); o += x.length; } return u; };
const sigHex = u => [...u].map(b => b.toString(16).padStart(2, '0')).join('');
const sigTxt = s => new TextEncoder().encode(s);
function sigStream(nonce, n) {
  const out = new Uint8Array(n), pre = sigCat(SIG.key, nonce, new Uint8Array(4)), L = pre.length;
  for (let k = 0, o = 0; o < n; k++, o += 32) { pre[L - 4] = k >>> 24; pre[L - 3] = (k >> 16) & 255; pre[L - 2] = (k >> 8) & 255; pre[L - 1] = k & 255; const blk = sha256(pre); out.set(blk.subarray(0, min(32, n - o)), o); }
  return out;
}
function sigSealU(pt) {
  const nonce = crypto.getRandomValues(new Uint8Array(12)), ks = sigStream(nonce, pt.length), ct = pt.map((b, i) => b ^ ks[i]);
  return b64e(sigCat(nonce, sha256(sigCat(SIG.key, nonce, ct)).subarray(0, 16), ct));
}
function sigOpenU(s) {
  try {
    const u = b64d(String(s)); if (u.length < 29 || u.length > 90000) return null; const nonce = u.subarray(0, 12), tag = u.subarray(12, 28), ct = u.subarray(28), want = sha256(sigCat(SIG.key, nonce, ct));
    for (let i = 0; i < 16; i++) if (want[i] !== tag[i]) return null;
    const ks = sigStream(nonce, ct.length); return ct.map((b, i) => b ^ ks[i]);
  } catch (e) { return null; }
}
const sigSeal = obj => sigSealU(sigTxt(JSON.stringify(obj)));
function sigOpen(s) { const u = sigOpenU(s); if (!u) return null; try { const o = JSON.parse(new TextDecoder().decode(u)); return o && typeof o === 'object' ? o : null; } catch (e) { return null; } }
function sigNewCode() { const r = crypto.getRandomValues(new Uint8Array(6)); return [...r].map(b => SIG_ABC[b % SIG_ABC.length]).join(''); }
// a world's own code is ten of them (fifty bits: nobody comes on it by trying); a lobby that lasts one battle keeps six
function sigWorldCode() { const r = crypto.getRandomValues(new Uint8Array(10)); return [...r].map(b => SIG_ABC[b % SIG_ABC.length]).join(''); }
const SIG_WORLD_RE = /^[A-HJ-NP-Z2-9]{10}$/;
const sigClean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);

// ---------------- a tiny MQTT client (3.1.1 over a WebSocket): connect, subscribe, publish ----------------
// O (optional) = { topics, on(topic, text) }: a board used for something other than game codes (the list of open lobbies)
function mqttOpen(B, i, O) {
  const url = typeof B === 'string' ? B : B && B.u, now0 = performance.now();
  const C = { url, i, ok: false, closed: false, buf: new Uint8Array(0), ping: now0, heard: now0, ws: null, fails: 0 };
  try { C.ws = new WebSocket(url, ['mqtt']); } catch (e) { C.closed = true; C.closeT = now0; return C; }
  const str = s => { const b = sigTxt(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pkt = (h, body) => { const out = [h]; let x = body.length; do { let d = x % 128; x = floor(x / 128); if (x > 0) d |= 128; out.push(d); } while (x > 0); const u = new Uint8Array(out.length + body.length); u.set(out); u.set(body, out.length); return u; };
  const send = u => { try { if (C.ws.readyState === 1) C.ws.send(u); } catch (e) { } };
  C.ws.binaryType = 'arraybuffer';
  C.ws.onopen = () => {
    // a few boards want a name and password; the public ones say what to use
    let fl = 2; const pay = [...str('ew' + sigHex(crypto.getRandomValues(new Uint8Array(8))))];
    if (B && B.user) { fl |= 0x80; pay.push(...str(B.user)); if (B.pass) { fl |= 0x40; pay.push(...str(B.pass)); } }
    send(pkt(0x10, [...str('MQTT'), 4, fl, 0, 50, ...pay]));
  };
  C.ws.onmessage = e => {
    if (!(e.data instanceof ArrayBuffer)) return; C.heard = performance.now(); C.buf = sigCat(C.buf, new Uint8Array(e.data));
    for (;;) {
      const b = C.buf; if (b.length < 2) break; let len = 0, mul = 1, i = 1;
      for (; i < 5 && i < b.length; i++) { len += (b[i] & 127) * mul; mul *= 128; if (!(b[i] & 128)) break; }
      if (i >= b.length || i >= 5) break; const start = i + 1; if (b.length < start + len) break;
      const type = b[0] >> 4, body = b.subarray(start, start + len); C.buf = b.slice(start + len);
      // on hello: listen to the game's board, and to my own mailbox on it (the relay)
      if (type === 2) { if (body[1] === 0) { C.ok = true; C.okAt = performance.now(); C.fails = 0; if (!O) SIG.everOk = true; C.ping = performance.now(); const sub = [0, 1]; if (O) for (const t of O.topics) sub.push(...str(t), 0); else { sub.push(...str(SIG.topic), 0); if (SIG.rid) sub.push(...str(SIG.topic + '/' + SIG.rid), 0); } send(pkt(0x82, sub)); } else C.close(); }
      else if (type === 3) { const tl = (body[0] << 8) | body[1], q = (b[0] >> 1) & 3, off = 2 + tl + (q ? 2 : 0), txt = new TextDecoder().decode(body.subarray(off)); if (O) { try { O.on(new TextDecoder().decode(body.subarray(2, 2 + tl)), txt); } catch (e) { } } else sigIn(txt); }
    }
  };
  C.ws.onclose = C.ws.onerror = () => { if (!C.closed) C.closeT = performance.now(); C.ok = false; C.closed = true; };
  C.pubTo = (topic, s) => { if (C.ok) send(pkt(0x30, [...str(topic), ...sigTxt(s)])); };
  C.pub = s => C.pubTo(SIG.topic, s);
  // keep the line warm, and notice when it has quietly died
  C.tick = now => { if (!C.ok) return; if (now - C.ping > 20000) { C.ping = now; send(new Uint8Array([0xC0, 0])); } if (now - C.heard > 50000) C.close(); };
  C.close = () => { if (!C.closed) C.closeT = performance.now(); C.closed = true; C.ok = false; try { if (C.ws.readyState === 1) C.ws.send(new Uint8Array([0xE0, 0])); C.ws.close(); } catch (e) { } };
  return C;
}
// ---------------- the board: send and hear sealed notes ----------------
function sigBrokers() { return Array.isArray(window.EW_BROKERS) && window.EW_BROKERS.length ? window.EW_BROKERS : SIG_BROKERS; }
// which boards this computer can reach right now (friends pick one you share)
function sigMask() { let m = 0; for (const C of SIG.conns) if (C.ok) m |= 1 << C.i; return m; }
function sigStart(code, role, on) {
  sigStop(); SIG.code = code; SIG.role = role; SIG.on = on; SIG.startT = performance.now(); SIG.seen.clear(); SIG.out = []; SIG.err = ''; SIG.everOk = false; SIG.okT = 0; SIG.darkT = 0;
  SIG.key = sha256(sigTxt('emberwake-key:' + code)); SIG.topic = 'emberwake/v2/' + sigHex(sha256(sigTxt('emberwake-topic:' + code))).slice(0, 24);
  SIG.rid = role === 'host' ? 'h' : SIG.myId;
  SIG.viaRoom = !!(NET.room && !window.EW_BROKERS);
  if (SIG.viaRoom) {
    // on claude.ai: the page's own live room carries the notes (nothing else may leave the page there)
    NET.room.join('sig-' + SIG.topic.slice(-24)).then(R => {
      if (SIG.code !== code) { try { R.leave(); } catch (e) { } return; } SIG.room = R;
      SIG.unsubs.push(R.onPeers(ch => {
        for (const pe of ch.peers || []) {
          if (pe.isMe) continue; const s = pe.presence; if (!s) continue;
          if (Array.isArray(s.m)) for (const x of s.m.slice(-8)) sigIn(x);
          const r = s.r && typeof s.r === 'object' ? s.r[SIG.rid] : null; if (Array.isArray(r)) for (const x of r.slice(0, 16)) sigIn(x);
        }
      }, () => { }));
      sigRoomPush();
    }, () => { });
  } else SIG.conns = sigBrokers().map((B, i) => mqttOpen(B, i));
}
function sigStop() {
  for (const C of SIG.conns) C.close(); SIG.conns = [];
  for (const u of SIG.unsubs) try { u(); } catch (e) { } SIG.unsubs = []; if (SIG.room) { try { SIG.room.leave(); } catch (e) { } SIG.room = null; }
  SIG.code = ''; SIG.role = ''; SIG.rid = ''; SIG.on = null; SIG.guests.clear(); SIG.host = null; SIG.answered = false; SIG.offer = '';
}
const sigReady = () => !!SIG.room || SIG.conns.some(C => C.ok);
// on claude.ai the notes, and any relayed bundles not yet received, ride in this page's presence
function sigRoomPush() {
  if (!SIG.room) return; const r = {};
  for (const P of COOP.peers.values()) if (P.relay && P.rid) { const a = []; for (const F of P.rw.values()) a.push(F.b); if (P.rAckF) a.push(P.rAckF); if (a.length) r[P.rid] = a; }
  SIG.room.presence({ m: SIG.out.map(o => o.s), r }).catch(() => { }); SIG.roomDirty = false; SIG.roomT = performance.now();
}
function sigSend(obj) {
  if (!SIG.code) return; obj.b = sigMask(); obj.z = rlyZ() ? 1 : 0; const s = sigSeal(obj); SIG.seen.add(s.slice(0, 22));
  // the newest of each kind of note is enough (an offer, an answer to a friend, the host's hello)
  const k = obj.t + ':' + (obj.g || ''); SIG.out = SIG.out.filter(o => o.k !== k); SIG.out.push({ k, s }); if (SIG.out.length > 8) SIG.out.shift();
  for (const C of SIG.conns) C.pub(s); sigRoomPush();
}
function sigIn(s) {
  if (typeof s !== 'string' || !SIG.code) return; const k = s.slice(0, 22); if (SIG.seen.has(k)) return; SIG.seen.add(k);
  if (SIG.seen.size > 3000) { const it = SIG.seen.values(); for (let i = 0; i < 1000; i++) SIG.seen.delete(it.next().value); }
  const u = sigOpenU(s); if (!u || !u.length) return;
  if (u[0] === 1) { try { rlyIn(u); } catch (e) { console.warn('relay', e); } return; }
  let m = null; try { m = JSON.parse(new TextDecoder().decode(u)); } catch (e) { return; }
  if (m && typeof m === 'object' && typeof m.t === 'string' && SIG.on) try { SIG.on(m); } catch (e) { console.warn('sig', e); }
}
// boards that dropped out are tried again, more patiently each time. (9.10: once none has answered for
// BALANCE_CONFIG.together.giveUp ms and nobody is here, PLAY TOGETHER says co-op can't connect, and the boards are dialed
// again only on its TRY AGAIN (sigTryAgain), or once every together.retry ms: a network that blocks them all is not
// knocked on for ever)
function sigKeep(now) {
  if (SIG.viaRoom) return; const list = sigBrokers();
  if (!COOP.peers.size && sigDark(now)) {
    if (!SIG.darkT) SIG.darkT = now; if (now - SIG.darkT < BALANCE_CONFIG.together.retry) return; SIG.darkT = now;
    SIG.conns.forEach((C, i) => { if (C.closed) { const N = mqttOpen(list[i], i); N.fails = (C.fails | 0) + 1; SIG.conns[i] = N; } }); return;
  }
  SIG.darkT = 0;
  SIG.conns.forEach((C, i) => {
    if (!C.closed) return; const wait = min(60000, 3000 * 2 ** min(5, C.fails | 0));
    if (now - (C.closeT || 0) > wait) { const N = mqttOpen(list[i], i); N.fails = (C.fails | 0) + 1; SIG.conns[i] = N; }
  });
}
// (9.10) no message board has answered for BALANCE_CONFIG.together.giveUp ms: since the code was opened, or since the
// last one that did dropped out. (On claude.ai the page's own room carries the notes: never dark there)
function sigDark(now) {
  if (!SIG.code || SIG.viaRoom || SIG.room || SIG.conns.some(C => C.ok)) return false;
  return (now || performance.now()) - max(SIG.startT, SIG.okT || 0) > BALANCE_CONFIG.together.giveUp;
}
// TRY AGAIN: the same code, every board dialed afresh
function sigTryAgain() { const code = SIG.code, md = SIG.mode; if (!code || SIG.role !== 'host') return; sigStart(code, 'host', sigHostMsg); SIG.mode = md; SIG.sayT = 0; sfx('ui'); }
// ---------------- hosting: anyone with the code can come in ----------------
function sigHost(mode) {
  if (!netOK()) return; if (SIG.role === 'host' && SIG.code) { SIG.mode = mode; return; }
  const keep = mode === 'world' && !WORLD.arena && !WORLD.guest && WORLD.id;
  if (!COOP.gcode) COOP.gcode = (keep && WORLD.gcode) || (mode === 'world' ? sigWorldCode() : sigNewCode()); SIG.mode = mode;
  if (keep && WORLD.gcode !== COOP.gcode) { WORLD.gcode = COOP.gcode; G.dirty = true; }
  sigStart(COOP.gcode, 'host', sigHostMsg); SIG.sayT = 0;
}
function sigHostMsg(m) {
  if (m.t !== 'offer' || typeof m.g !== 'string' || !/^[0-9a-f]{12}$/.test(m.g) || typeof m.sdp !== 'string') return;
  const P0 = SIG.guests.get(m.g); if (P0) { if (m.b) P0.bm = m.b | 0; if (P0.answer) sigSend({ t: 'answer', g: m.g, sdp: P0.answer === 'R' ? '' : P0.answer, r: P0.answer === 'R' ? 1 : 0 }); return; }
  if ((m.v | 0) !== NETV) { sigSend({ t: 'old', g: m.g, v: NETV, gv: GAME_VERSION + 'v' + NETV }); return; }
  if ([...COOP.peers.values()].filter(P => P.ok || P.connT).length >= brMaxG()) { sigSend({ t: 'full', g: m.g }); return; }
  sigAccept(m);
}
async function sigAccept(m) {
  if (!COOP.role) coopHostStart();
  const P = { id: 'g' + COOP.seq++, pc: null, open: false, ok: false, name: cleanName(m.n) || 'WAKER', snaps: [], connT: performance.now(), sig: m.g, answer: '', bm: m.b | 0, rz: !!m.z };
  SIG.guests.set(m.g, P);
  const viaRelay = () => { P.answer = 'R'; COOP.peers.set(P.id, P); sigSend({ t: 'answer', g: m.g, sdp: '', r: 1 }); COOP.note = P.name + ' is coming in...'; COOP.err = ''; };
  // the friend's window can't make direct links (or this one can't): straight to the relay
  if (m.r || !m.sdp || !rtcOK()) return viaRelay();
  try {
    const pc = P.pc = new RTCPeerConnection(ICE); pc.ondatachannel = e => wireDC(P, e.channel); watchPC(P);
    await pc.setRemoteDescription({ type: 'offer', sdp: m.sdp }); await pc.setLocalDescription(await pc.createAnswer()); await iceDone(pc, 2600);
    if (SIG.guests.get(m.g) !== P) return;
    P.answer = pc.localDescription.sdp; COOP.peers.set(P.id, P); sigSend({ t: 'answer', g: m.g, sdp: P.answer }); COOP.note = P.name + ' is coming in...'; COOP.err = '';
  } catch (e) { const pc = P.pc; P.pc = null; try { pc && pc.close(); } catch (_) { } if (SIG.guests.get(m.g) === P) viaRelay(); }
}
function sigStopHosting() { if (SIG.role === 'host') sigStop(); COOP.gcode = ''; }
// (9.10) STOP HOSTING, in PLAY TOGETHER while nobody is here: the code is put away, the boards let go, and the mark by the
// clock goes (8-panels.js hOpenMark). Opening PLAY TOGETHER again opens the town again, with the same code
function coopStopHosting() { sigStopHosting(); closeUI(); sfx('ui'); }

// ---------------- joining with a code ----------------
async function sigJoin(code) {
  code = sigClean(code); COOP.err = ''; COOP.note = '';
  if (code.length !== 6 && code.length !== 10) { COOP.err = "A world's code is 10 letters and numbers, like K7P2QXM4RD. (A battle lobby's is 6.)"; return; }
  if (!netOK()) { COOP.err = 'This window cannot reach the internet. Open Emberwake.html in Chrome, Safari, Edge or Firefox.'; return; }
  if (COOP.busy) return; COOP.busy = true; coopReset(); COOP.busy = true; COOP.note = 'Getting ready...'; const tok = SIG.tok = (SIG.tok | 0) + 1; G.skin = FORM.skin | 0; FORM.nick = coopName(); FORM.gcode = code;
  try {
    const P = { id: 'h', pc: null, open: false, ok: false, name: 'HOST', snaps: [] }; let sdp = '';
    // try for a direct line first; if this window can't make one, the relay will carry everything
    if (rtcOK()) try {
      const pc = P.pc = new RTCPeerConnection(ICE), dc = pc.createDataChannel('ew', { ordered: true });
      wireDC(P, dc); watchPC(P); await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc, 2600); sdp = pc.localDescription.sdp || '';
    } catch (e) { const pc = P.pc; P.pc = null; P.dc = null; try { pc && pc.close(); } catch (_) { } }
    if (tok !== SIG.tok) { try { P.pc && P.pc.close(); } catch (e) { } return; }
    COOP.role = 'guest'; COOP.pend = P; COOP.peers.set('h', P); COOP.joinBR = false; COOP.joinWorld = '';
    SIG.myId = sigHex(crypto.getRandomValues(new Uint8Array(6))); sigStart(code, 'guest', sigGuestMsg); SIG.offer = sdp || 'R'; SIG.offerT = 0; SIG.stage = 'look'; COOP.lastCode = code;
    COOP.note = 'Looking for game ' + code + '...';
  } catch (e) { COOP.err = 'Could not start a connection in this window.'; coopReset(); }
  COOP.busy = false;
}
function sigGuestMsg(m) {
  const P = COOP.peers.get('h'); if (!P || SIG.role !== 'guest') return;
  if (m.t === 'host') {
    if (m.b) P.bm = m.b | 0; P.rz = !!m.z; if (COOP.joined) return;
    if ((m.v | 0) !== NETV) { sigGuestFail(versionClash(m.gv, m.v)); return; }
    if (!SIG.host) { SIG.host = m; P.name = cleanName(m.n) || 'HOST'; COOP.hostName = P.name; COOP.joinBR = m.mode === 'br' || m.mode === 'wilds'; COOP.joinWorld = String(m.w || '').slice(0, 30); SIG.stage = 'found'; COOP.note = (Array.isArray(m.q) ? 'Found the town' + (COOP.joinWorld ? ' ' + COOP.joinWorld : '') : 'Found ' + P.name + (m.mode === 'wilds' ? "'s lobby for THE WILDS" : COOP.joinBR ? "'s battle royale lobby" : "'s world" + (COOP.joinWorld ? ', ' + COOP.joinWorld : ''))) + '. Connecting...'; SIG.offerT = 0; }   // (m.q: a Hearth town, which is nobody's more than anyone's who is in it)
  } else if (m.g === SIG.myId) {
    if (m.t === 'answer' && !SIG.answered && typeof m.sdp === 'string') {
      SIG.answered = true; SIG.stage = 'link'; P.connT = performance.now(); if (m.b) P.bm = m.b | 0; P.rz = !!m.z;
      const relay = () => { if (!P.relay) { SIG.stage = 'relay'; rlyBegin(P); } };
      if (m.r || !m.sdp || !P.pc) relay(); else P.pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(relay);
    }
    else if (m.t === 'full') sigGuestFail('That game is full.');
    else if (m.t === 'old') sigGuestFail(versionClash(m.gv, m.v));
  }
}
// a code nobody answers: a host says so every 2 seconds on every board they reach. Every board this computer has reached
// has been listened to for BALANCE_CONFIG.together.quiet ms, and the rest have had their time to answer: nobody is there
function sigNobody(now, age) {
  const Q = BALANCE_CONFIG.together; if (SIG.room || COOP.retry || !SIG.conns.some(C => C.ok)) return false;   // (on the way back in after a line was lost, the host may be a while coming back too)
  return SIG.conns.every(C => C.ok ? now - (C.okAt || now) > Q.quiet : C.closed || age > Q.slow);
}
function sigGuestFail(msg) { coopReset(); sigStop(); COOP.err = msg; COOP.note = ''; SIG.stage = ''; }
// every frame: keep the boards alive, say hello as host, resend the offer as guest,
// carry relayed talk, and give up kindly
function sigTick() {
  if (!SIG.code) return; const now = performance.now();
  for (const C of SIG.conns) if (C.tick) C.tick(now);
  sigKeep(now); if (SIG.conns.some(C => C.ok)) { SIG.everOk = true; SIG.okT = now; }
  if (COOP.peers.size) rlyTick(now);
  if (SIG.room && SIG.roomDirty && now - (SIG.roomT || 0) > RLY_ROOM.ms) sigRoomPush();
  if (SIG.role === 'host') {
    // (9.10) PLAY TOGETHER was shut while no board answers and nobody is here (none ever did, or none has for a while): the
    // town was open to no one, so the code is put away rather than dialed for as long as the town is played
    if (SIG.mode === 'world' && UI.open !== 'coop' && !COOP.peers.size && !SIG.room && (!SIG.everOk && !hMemOpening(now) || sigDark(now))) { sigStopHosting(); return; }   // (hMemOpening: a town its members keep is opened by itself, and has the boards' time to answer: 16-hearth/99-members.js)
    if (now - SIG.sayT > 2000) {
      SIG.sayT = now;
      const n = [...COOP.peers.values()].filter(P => P.ok).length;
      sigSend({ t: 'host', n: coopName(), mode: SIG.mode || 'world', w: SIG.mode === 'br' || SIG.mode === 'wilds' ? '' : WORLD.name, v: NETV, gv: GAME_VERSION + 'v' + NETV, full: n >= brMaxG() ? 1 : 0 });
    }
    for (const [g, P] of SIG.guests) if (COOP.peers.get(P.id) !== P && !P.ok && now - P.connT > 30000) SIG.guests.delete(g);
    if (!SIG.viaRoom && NET.room && !window.EW_BROKERS && !COOP.peers.size) { const c = SIG.code, md = SIG.mode; sigStart(c, 'host', sigHostMsg); SIG.mode = md; }
    return;
  }
  const P = COOP.peers.get('h'); if (!P) { sigStop(); return; }
  // once in, the boards stay open: if the direct line ever breaks, the relay takes over
  if (P.ok || COOP.joined || (BR.on && BR.via === 'rtc')) return;
  if (SIG.answered && !P.relay && !dcOpen(P) && now - P.connT > RLY_AFTER) { SIG.stage = 'relay'; rlyBegin(P); }
  if (!SIG.answered && SIG.offer && now - SIG.offerT > (SIG.host ? 2500 : 3500) && sigReady()) { SIG.offerT = now; sigSend({ t: 'offer', g: SIG.myId, n: coopName(), sk: G.skin | 0, v: NETV, gv: GAME_VERSION + 'v' + NETV, sdp: SIG.offer === 'R' ? '' : SIG.offer, r: SIG.offer === 'R' ? 1 : 0 }); }
  const age = now - SIG.startT;
  if (!SIG.room && !SIG.everOk && !SIG.answered && age > 9000) sigGuestFail("Can't reach the internet to look for that game. Check your connection and try again.");
  else if (!SIG.host && !SIG.answered && (age > 16000 || sigNobody(now, age))) sigGuestFail('No game is open with that code. Check it with your friend, who needs PLAY TOGETHER open. (A game on the claude.ai page can only be joined from that page.)');
  else if (SIG.answered && now - P.connT > 35000) sigGuestFail("Found your friend's game, but couldn't get through to it. Check that you both have internet, then try again.");
}

// ---------------- what this computer can do, in a line ----------------
// (the build date alone can read the same for two builds of one day: the network version tells them apart. It rides on the
//  date we send as well, 12 letters at most, so an older build that only shows the date shows it too)
function versionClash(gv, v) {
  let theirs = gv ? String(gv).slice(0, 16).replace(/v(\d+)$/, ' v$1') : ''; if (theirs && !/ v\d+$/.test(theirs) && (v | 0) > 0) theirs += ' v' + (v | 0);
  const mine = GAME_VERSION + ' v' + NETV;
  return 'Your friend has a different version of Emberwake' + (theirs ? ' (' + theirs + '; yours is ' + mine + ')' : ' (yours is ' + mine + ')') + '. You both need the same one: send each other the newest Emberwake.html or app.';
}
// can this computer make direct links? A public STUN server tells us how we look from outside.
const PROBE = { st: '' };
async function netProbe() {
  if (PROBE.st) return; if (!rtcOK()) { PROBE.st = 'none'; return; } PROBE.st = 'checking'; let pc = null;
  try {
    pc = new RTCPeerConnection(ICE); pc.createDataChannel('probe'); await pc.setLocalDescription(await pc.createOffer()); await iceDone(pc, 4000);
    const sdp = (pc.localDescription && pc.localDescription.sdp) || ''; PROBE.st = /typ srflx/.test(sdp) ? 'yes' : 'no';
  } catch (e) { PROBE.st = 'no'; }
  try { pc && pc.close(); } catch (e) { }
}
function netStatus() {
  const boards = SIG.room ? 'claude.ai room: connected' : 'Message boards reached: ' + SIG.conns.filter(C => C.ok).length + ' of ' + SIG.conns.length;
  const d = { yes: 'direct links work here', no: 'direct links blocked here (the relay will carry the game)', none: 'no direct links in this window (the relay will carry the game)', checking: 'checking direct links...' }[PROBE.st] || '';
  return boards + (d ? ' - ' + d : '');
}
// a page that is hosting or playing online holds a lock, so the browser doesn't freeze it in the background. (9.10: only
// while that is of use: a message board answers, a friend is connected, or an online trial is on. A code that reaches no
// board kept it before)
const AWAKE = { on: false, release: null };
const netAwakeWanted = () => sigReady() || [...COOP.peers.values()].some(P => P.ok) || !!(BR.on && BR.via !== 'solo');
function netKeepAwake(on) {
  if (on === AWAKE.on) return; AWAKE.on = on;
  if (on) { try { navigator.locks.request('emberwake-online', () => new Promise(r => { AWAKE.release = r; })).catch(() => { }); } catch (e) { } }
  else { try { AWAKE.release && AWAKE.release(); } catch (e) { } AWAKE.release = null; }
}

// ---------------- getting back in ----------------
// the line to the host broke for good (internet down for a while): keep trying the same code a few times
const RETRIES = 5;
function coopRetryTick(now) {
  const R = COOP.retry; if (!R) return;
  if (G.state !== 'join' || COOP.long) { COOP.retry = null; return; }
  if (COOP.role || COOP.busy || SIG.code || now < R.at) return; // a try is still going, or it's not time yet
  if (R.n >= RETRIES) { COOP.retry = null; COOP.err = "Couldn't get back in. Check your internet connection, then press JOIN to try again."; return; }
  R.n++; R.at = now + 6000; sigJoin(R.code);
}

// ---------------- the screens ----------------
const sigSpaced = s => s.split('').join(' ');
// PLAY TOGETHER (a place of the menu kit: a campfire with two heads, fireflies): who is here, your name, your game code
// at scale 3 with COPY and NEW CODE, how it is going (one line, with TRY AGAIN or STOP HOSTING at its end), and the way
// to long codes. (9.10: the boards reached and the version asked for were two more lines, stacked over this one; a
// friend with another version is told both versions when they try: versionClash)
function drawCoopPanel(c) {
  if (COOP.long && !netGuest()) return drawCoopLong(c);
  const S = KIT.sizes, narrow = menuMode() === 'narrow', w0 = min(400, VS.uw - (narrow ? 12 : 24)), fw = w0 - 20, fr = KIT.T ? 24 : 14;
  const guest = netGuest(), hearth = !!WORLD.hearth, town = hearth && guest, friends = hearth ? [] : [...COOP.peers.values()].filter(P => P.ok && P.f), ok = netOK();   // (town: a friend in a Hearth town. Everyone there is named in one line; there is no GO TO, which moves the old game's player)
  const L = s => wrapC(s, fw), who = 14 + friends.length * fr + 3;
  let body;
  const guestL = L(town ? 'Everyone here has the same say in this town.' + (SIG_WORLD_RE.test(WORLD.gcode || '') ? ' Its code is ' + sigSpaced(WORLD.gcode) + '.' : '') + (hMemKeeps() ? ' This computer keeps the town and your pack: its code opens the town at any time, with the others or without.' : ' Your pack is kept on this computer for next time.') : 'You are in ' + (COOP.hostName || 'a friend') + "'s world. Your pack is saved on this computer for next time."), noL = L('This window cannot connect to other computers. Open Emberwake.html in Chrome, Safari, Edge or Firefox to play together.');
  // (9.10) live: a board answers (the code works); dark: none has for BALANCE_CONFIG.together.giveUp ms (sigDark). The
  // button at the line's end: TRY AGAIN in the dark, else STOP HOSTING while nobody is here (as NEW CODE: one here would
  // be cut off)
  const live = ok && !guest && sigReady(), dark = ok && !guest && sigDark(performance.now()), alone = !COOP.peers.size;
  const st = COOP.err ? [COOP.err, '#ff9a8a'] : COOP.note ? [COOP.note, '#7ddc6f'] : dark ? ["Can't reach any message board from this network: co-op won't work here.", '#ffb347'] : live ? [hearth ? 'Ready. Anyone with this code can come in, up to 3 friends at a time.' : 'Ready. Up to 3 friends can join with this code.', '#7ddc6f'] : ['Getting ready...', '#ffd35a'];
  const sbw = textW('STOP HOSTING') + (KIT.T ? 24 : 14), sact = dark ? ['TRY AGAIN', sigTryAgain, 'Dial the message boards again.'] : alone ? ['STOP HOSTING', coopStopHosting, 'Close your town to friends: the code stops working until PLAY TOGETHER is opened again.'] : null;
  const stL = wrapC(st[0], sact ? fw - sbw - S.gap : fw), stH = max(stL.length * 9, sact ? S.sm : 0), ch = S.sm * 2 + S.gap + 8;
  if (guest) body = who + guestL.length * 9 + 4;
  else if (!ok) body = who + noL.length * 9 + 4;
  else body = who + (S.fh + 8) * (hearth ? 1 : 2) + 10 + ch + 6 + stH + 3 + (COOP.copied > 0 && COOP.copyFail ? 10 : 0);   // (your name, and the default for new friends: a row each)
  const F = menuFrame('coop', 400, 29 + body + S.bh + 10), K = pcard(c, 'coop', 0, 0, 'PLAY TOGETHER', { frame: F, foot: true, dom: true }), fx = K.x + 10, w = K.w - 20; let ty = K.by;
  // everyone here: how each is connected, and a way to go to them
  drawText(c, fitText(hearth ? 'IN THIS TOWN: ' + [coopName(), ...hCoWardens().map(q => q.n)].join(', ') : 'IN THIS WORLD: ' + coopName() + (guest ? '' : ' (host)'), w), fx, ty, '#8ff5e6'); ty += 14;   // (a town's members are named alike: whose game it runs on is not said)
  for (const P of friends) {
    const f = P.f, here = netFriends().includes(f), tag = P.ghostPeer ? 'through your host' : linkTag(P), ry = ty + round((fr - 8) / 2) - 1, gw = KIT.T ? 56 : 46;
    drawText(c, fitText(P.name + (P.id === 'h' ? ' (host)' : ''), 90), fx + 6, ry, '#e8edf2');
    drawText(c, fitText(tag, w - 210 - gw), fx + 100, ry, P.relay && !dcOpen(P) ? '#ffd35a' : '#8b8fa3');
    if (!guest && P.id !== 'h') {
      const perm = coopPermission(P.permission || 'visitor');
      pbtn(c, fx + w - 170, ty, 82, fr - 3, perm.toUpperCase(), () => {
        const next = P.permission === 'visitor' ? 'partner' : P.permission === 'partner' ? 'spectator' : 'visitor';
        coopSetGuestPermission(P.id, next);
      }, { hint: 'Change ' + P.name + "'s permission." });
      pbtn(c, fx + w - 82, ty, 82, fr - 3, 'REMOVE', () => coopKick(P.id), { danger: true, hint: 'Remove ' + P.name + ' from this world.' });
    } else if (here && !f.dead) pbtn(c, fx + w - gw, ty, gw, fr - 3, 'GO TO', () => goToFriend(f), { hint: 'Go to ' + P.name + '.' });
    else drawText(c, f.dead ? 'resting' : 'elsewhere', fx + w - textW(f.dead ? 'resting' : 'elsewhere'), ry, '#6a6485');
    ty += fr;
  }
  ty += 3;
  const bw = KIT.T ? 150 : 130;
  if (guest) { guestL.forEach((l, i) => drawText(c, l, fx, ty + i * 9, '#d8d4e6')); kbutton(c, K.x + K.w - 8 - bw, K.footY + 5, bw, town ? 'LEAVE THE TOWN' : 'LEAVE THEIR WORLD', () => { closeUI(); quitToTitle(); }, { danger: true, hint: 'Back to the home page. Your pack is kept.' }); pfoot(c, K, '', K.w - bw - 24); return; }
  if (!ok) { noL.forEach((l, i) => drawText(c, l, fx, ty + i * 9, '#ffb347')); return; }
  sigHost('world');
  drawText(c, 'YOUR NAME', fx, ty + round((S.fh - 8) / 2), '#b9bdd0'); const el = domBig(domBox('hname', fx + 62, ty, min(140, w - 62), S.fh, { input: true, onEsc: coopNameEsc, val: FORM.nick || G.nick || 'WAKER' })); const nm = cleanName(el.value); if (nm && nm !== FORM.nick) { FORM.nick = nm; if (G.p) G.p.name = nm; } ty += S.fh + 8;
  if (!hearth) {   // (a town has no roles to hand out: everyone in it is a member. 16-hearth/99-members.js)
    drawText(c, 'NEW JOIN DEFAULT', fx, ty + 5, '#b9bdd0');
    pbtn(c, fx + w - 150, ty, 150, S.fh, COOP.defaultPermission.toUpperCase(), () => {
      COOP.defTouched = 1; COOP.defaultPermission = COOP.defaultPermission === 'visitor' ? 'spectator' : COOP.defaultPermission === 'spectator' ? 'partner' : 'visitor';
    }, { hint: 'Default permission for players joining for the first time.' });
    ty += S.fh + 8;
  }
  drawText(c, hearth ? "THE TOWN'S CODE" : 'YOUR GAME CODE', fx, ty, '#b9bdd0'); ty += 10;
  // the code itself, big, on a lit strip, with COPY and NEW CODE beside it. (9.10: grey, and no COPY, until a message board
  // answers: nobody can use it before that)
  const cbw = KIT.T ? 72 : 58, cw = w - cbw - S.gap, raw = COOP.gcode || '..........', wide = sigSpaced(raw), sc = textW(wide) * 3 <= cw - 8 ? 3 : 2, code = textW(wide) * sc <= cw - 8 ? wide : raw;   // (ten letters: spaced out where there is room for that, set close on a small phone)
  c.fillStyle = '#16121f'; c.fillRect(fx, ty, cw, ch); c.fillStyle = live ? KIT.col : '#4a4460'; c.fillRect(fx, ty, cw, 1); c.fillStyle = '#2b2740'; c.fillRect(fx, ty + ch - 1, cw, 1);
  textC(c, code, fx + cw / 2, ty + round((ch - 8 * sc) / 2), live ? '#ffd35a' : '#6a6485', sc, textO);
  kbutton(c, fx + w - cbw, ty + 3, cbw, copyLabel(), () => copyText(COOP.gcode, 'gcopy'), { small: true, off: !live, hint: live ? 'Copy the code to send it.' : 'Nobody can use the code until a message board answers.' });
  // a fresh code would cut off anyone using this one, so it's only offered while nobody is here
  if (!COOP.peers.size) kbutton(c, fx + w - cbw, ty + 3 + S.sm + S.gap, cbw, 'NEW CODE', () => { sigStopHosting(); COOP.gcode = sigWorldCode(); sigHost('world'); sfx('ui'); }, { small: true, hint: 'A different code (the old one stops working).' });
  ty += ch + 6;
  { const dy = round((stH - stL.length * 9) / 2); stL.forEach((l, i) => drawText(c, l, fx, ty + dy + i * 9, st[1])); }
  if (sact) kbutton(c, fx + w - sbw, ty + round((stH - S.sm) / 2), sbw, sact[0], sact[1], { small: true, danger: sact[0] === 'STOP HOSTING', hint: sact[2] });
  ty += stH + 3;
  if (COOP.copied > 0 && COOP.copyFail) { copyHint(c, fx, ty); ty += 10; }
  const lw = KIT.T ? 176 : 150;
  kbutton(c, K.x + K.w - 8 - lw, K.footY + 5 + round((S.bh - S.sm) / 2), lw, 'USE LONG CODES INSTEAD', () => { COOP.long = true; COOP.err = ''; sfx('ui'); }, { small: true, short: 'LONG CODES', hint: 'No internet lookup: you swap two long codes by chat instead.' });
  pfoot(c, K, kb('Esc closes this; your world keeps running.', 'Your world keeps running while this is open.'), K.w - lw - 24);
}
// ---------------- JOIN A FRIEND: THE SIGNAL BEACON (built with the menu kit, 10-interface/4-menu-kit.js) ----------------
// Two cards: YOU (the name and look you bring) and THEIR CODE (the world's ten-letter code, a lamp lit for each letter).
// The long-code way in (drawJoinLong, 1-co-op.js) keeps YOU and swaps the second card for A LONG INVITE.
Object.assign(MENU_ART, {
  // a beacon tower whose lamp pulses every 2 s
  beacon(c, x, y) {
    const on = performance.now() % 2000 < 1000;
    c.fillStyle = '#514c62'; c.fillRect(x + 6, y + 6, 4, 9); c.fillRect(x + 4, y + 14, 8, 2);
    c.fillStyle = '#365058'; c.fillRect(x + 5, y + 5, 6, 1); c.fillRect(x + 5, y + 1, 6, 1); c.fillRect(x + 7, y, 2, 1);
    c.fillStyle = on ? '#c9ffb8' : '#58a868'; c.fillRect(x + 6, y + 2, 4, 3);
    c.fillStyle = '#8b8fa3'; c.fillRect(x + 7, y + 9, 2, 2);
    if (on) { c.fillStyle = '#7ddc6f'; c.fillRect(x + 1, y + 3, 3, 1); c.fillRect(x + 12, y + 3, 3, 1); c.fillRect(x + 2, y + 1, 2, 1); c.fillRect(x + 12, y + 5, 2, 1); }
  },
  // the long invite: a beacon with a letter rolled beside it
  letter(c, x, y) {
    const f = (performance.now() / 110) | 0;
    c.fillStyle = '#e3d8c2'; c.fillRect(x + 1, y + 4, 14, 9); c.fillStyle = '#b9b0a0'; c.fillRect(x + 1, y + 4, 14, 1); c.fillRect(x + 2, y + 5, 2, 1); c.fillRect(x + 12, y + 5, 2, 1); c.fillRect(x + 4, y + 6, 2, 1); c.fillRect(x + 10, y + 6, 2, 1); c.fillRect(x + 6, y + 7, 4, 1);
    c.fillStyle = '#c94a4e'; c.fillRect(x + 7, y + 8, 3, 3);
    c.fillStyle = f % 8 < 4 ? '#7ddc6f' : '#58a868'; c.fillRect(x + 11, y + 1, 2, 2);
  }
});
const joinBusy = () => (SIG.role === 'guest' && !!SIG.code) || COOP.busy;
function joinGo() { if (!joinBusy()) sigJoin(domVal('gcin')); }
function joinCancel() { SIG.tok = (SIG.tok | 0) + 1; COOP.retry = null; coopReset(); sigStop(); COOP.note = ''; COOP.err = ''; COOP.busy = false; sfx('ui'); }
function joinBack() {
  UI.focus = null;
  if (COOP.long) { COOP.long = false; coopLeave(); COOP.err = ''; sfx('ui'); return; }
  COOP.retry = null; coopLeave(); coopReset(); sigStop(); COOP.err = ''; COOP.note = ''; G.state = 'title'; sfx('ui');
}
function joinLongOpen() { COOP.long = true; COOP.err = ''; sigStop(); sfx('ui'); }
// YOU: the name and the look you bring to their world
const joinYouH = () => 29 + (KIT.T ? 34 : 28) + 2 + KIT.sizes.tileH + 6;
function joinYou(c, x, y, w, h) {
  const K = kcard(c, x, y, w, h, 'join', 'YOU', { art: 'beacon', i: 0 }); let yy = K.by + 1;
  yy += kfield(c, K.x + 8, yy, K.w - 16, 'nick', 'NAME', 'WAKER', { hint: 'The name your friends see over your head.' }) + 2;
  klook(c, K.x + 8, yy, K.w - 16, { hat: false });
}
// the ten lamps over the code box: one lit for each letter typed (a battle lobby's code lights six of them)
function joinLamps(c, x, y, w) {
  const N = 10, n = min(N, domVal('gcin').replace(/[^a-z0-9]/gi, '').length), busy = joinBusy(), now = performance.now(), g = floor((w - N * 8) / (N - 1));
  for (let i = 0; i < N; i++) {
    const lx = x + i * (8 + g), on = busy ? ((now / 160 | 0) % N) === i || i < n : i < n;
    if (on) { const ga = c.globalAlpha; c.globalAlpha = ga * .6; c.drawImage(kitGlow(8, '#7ddc6f', .5), lx - 4, y - 5); c.globalAlpha = ga; }
    c.fillStyle = '#2b2740'; c.fillRect(lx, y, 8, 6); c.fillStyle = on ? '#c9ffb8' : '#1d1a29'; c.fillRect(lx + 1, y + 1, 6, 4); if (on) { c.fillStyle = '#7ddc6f'; c.fillRect(lx + 1, y + 4, 6, 1); }
  }
}
// what is happening: one wrapped status line with its colour, and the stage while it looks
function joinStatus() {
  const st = COOP.retry ? 'Lost the connection to ' + (COOP.retry.town ? 'the town' : COOP.hostName || 'your friend') + '. Getting back in (try ' + max(1, COOP.retry.n) + ' of ' + RETRIES + ')...' : COOP.err || COOP.note;
  return st ? { text: st, kind: COOP.err && !COOP.retry ? 'err' : COOP.retry ? 'warn' : 'ok' } : null;
}
function joinStage() { const d = '.'.repeat(1 + ((G.time >> 4) % 3)); return SIG.stage === 'relay' ? 'no direct line here, going through the relay' + d : SIG.stage === 'link' ? 'connecting' + d : SIG.stage === 'found' ? 'saying hello' + d : 'searching' + d; }
function joinCodeH(w) {
  const S = KIT.sizes, m = joinStatus(), cw = w - 16;
  if (!netOK()) return 29 + 30 + S.sm + 8 + S.bh + 10;
  return 29 + 9 + (KIT.T ? 22 : 20) + 6 + (m ? wrapC(m.text, cw - 8).length * 9 + 2 : 0) + (joinBusy() ? 11 : 0) + 4 + S.sm + 8 + S.bh + 10;
}
function joinCode(c, x, y, w, h) {
  const S = KIT.sizes, K = kcard(c, x, y, w, h, 'join', 'THEIR CODE', { art: 'beacon', i: 1, dom: true, foot: true }), cx = K.x + 8, cw = K.w - 16, busy = joinBusy(); let yy = K.by + 1;
  if (!netOK()) {
    for (const l of wrapC('This window cannot connect to other computers. Open Emberwake.html in Chrome, Safari, Edge or Firefox to play together.', cw)) { drawText(c, l, cx, yy, '#ffb347'); yy += 9; }
    yy += 4;
  } else {
    const bw = min(cw, KIT.T ? 190 : 172), bh = KIT.T ? 22 : 20;
    joinLamps(c, cx + 4, yy - 1, bw - 8); yy += 9;
    const el = domBig(domBox('gcin', cx, yy, bw, bh, { input: true, ph: 'K7P2QXM4RD', onEnter: joinGo, onEsc: el => { el.blur(); KIT.focus = null; }, onTab: (el, back) => { el.blur(); kitNav(back ? -1 : 1, 'field:gcode'); } })); el.maxLength = 12;
    if (!el.dataset.pre && FORM.gcode) { el.value = FORM.gcode; el.dataset.pre = '1'; }
    // a computer can type the code as soon as the card opens, and Tab stops at the box like at any field
    kctrl({ tag: 'field:gcode', kind: 'btn', x: cx, y: yy, w: bw, h: bh, fn: () => el.focus() });
    if (!KIT.T && document.activeElement !== el && (el.dataset.t0 !== String(KIT.enter.t0) || (KIT.kbd && KIT.focus === 'field:gcode'))) { el.dataset.t0 = KIT.enter.t0; el.focus(); }
    el.style.borderColor = busy ? '#7ddc6f' : '#6a6485';

    yy += bh + 6;
    const m = joinStatus(); if (m) yy += kmsg(c, cx, yy, cw, m) + 2;
    if (busy) { drawText(c, fitText(joinStage(), cw), cx, yy, '#8b8fa3'); yy += 11; }
    yy += 4;
  }
  kbutton(c, cx, yy, min(cw, 170), 'I HAVE A LONG INVITE CODE', joinLongOpen, { small: true, short: 'A LONG INVITE CODE' }); yy += S.sm + 8;
  const bk = KIT.T ? 64 : 60, fy = K.footY + 5, mw = min(150, cw - bk - S.gap);
  if (!netOK()) { } else if (!busy && !COOP.retry) kbutton(c, cx, fy, mw, 'JOIN', joinGo, { main: true, hint: 'Find their game and step in.' });
  else kbutton(c, cx, fy, mw, 'CANCEL', joinCancel, { hint: 'Stop looking for their game.' });
  kbutton(c, K.x + K.w - 8 - bk, fy, bk, 'BACK', menuBack, { hint: 'Back to the home page.' });
}
// both ways in: YOU beside (or, on a phone held upright, above) the code card
function joinLayout(c, codeH) {
  const narrow = menuMode() === 'narrow', yh = joinYouH();
  if (narrow) { const F = menuFrame('join', 228, yh + 8 + codeH(228)); menuHero(c, 'join', F); return { you: [F.x, F.y, F.w, yh], code: [F.x, F.y + yh + 8, F.w, F.h - yh - 8] }; }
  const F0 = menuFrame('join', 520, 400), yw = min(196, floor(F0.w * .38)), F = menuFrame('join', 520, max(yh, codeH(F0.w - yw - 10)));
  return { you: [F.x, F.y, yw, yh], code: [F.x + yw + 10, F.y, F.w - yw - 10, F.h] };
}
function drawJoin(c) {
  menuBackdrop(c, 'join'); kview(COOP.long ? 'joinlong' : 'join');
  if (COOP.long) return drawJoinLong(c);
  const L = joinLayout(c, joinCodeH);
  joinYou(c, ...L.you); joinCode(c, ...L.code);
}
Object.assign(MENUS, {
  join: {
    col: '#7ddc6f', art: 'beacon', motes: 'fireflies', place: 'THE SIGNAL BEACON', sound: 'ting', glow: { x: .85, y: .4 },
    idle: () => COOP.long ? kb('Paste their invite, make your reply, send it back.', 'Paste their invite, then send your reply back.') : kb('Type the code your friend gives you, then Enter.', 'Type the code your friend gives you.'),
    diorama(x, W, H) {
      // a beacon tower on the skyline
      const tx = round(W * .9) - 9, ty = H - 104; x.fillStyle = '#1d1a29'; x.fillRect(tx, ty + 14, 18, 90); x.fillRect(tx - 4, ty + 100, 26, 4); x.fillStyle = '#2b2740'; x.fillRect(tx - 3, ty + 8, 24, 6); x.fillRect(tx + 2, ty, 14, 8);
      x.fillStyle = '#120d1f'; for (let k = 0; k < 4; k++) x.fillRect(tx + 7, ty + 30 + k * 18, 4, 6);
    },
    live(c, uw, uh, now) {
      // its light, a cone that pulses every 2 s
      const W = ceil(uw), H = ceil(uh), lx = round(W * .9), ly = H - 100, p = .5 + .5 * sin(now / 2000 * TAU), ga = c.globalAlpha;
      c.globalAlpha = .25 + .35 * p; c.drawImage(kitGlow(30, '#7ddc6f', 1), lx - 30, ly - 30);
      c.fillStyle = '#7ddc6f'; for (let k = 0; k < 6; k++) { c.globalAlpha = (.05 + .07 * p) * (1 - k / 7); c.fillRect(lx - 30 - k * 34, ly - 2 - k * 4, 34, 4 + k * 8); }
      c.globalAlpha = ga; c.fillStyle = p > .5 ? '#c9ffb8' : '#7ddc6f'; c.fillRect(lx - 3, ly - 2, 6, 4);
    },
    back: joinBack
  }
});
