// Sounds played into a quiet room, and measured (tests/hearth/growl.py, strike.py). Given [[name, a function that plays
// it], ...], each is played alone into an offline audio context (nothing is heard; the game's own sounds are hushed
// meanwhile), 22050 samples a second, and measured in 5 ms steps: how loud at its loudest (peak), and when (at); the
// loudest of its first 20 ms against that (first: a struck sound is loudest at once); how long it takes from a tenth of
// its loudest to half of it (rise: a struck or a beeped sound is there at once, 0; a bird's note swells); how long it
// lasts above a tenth of its loudest (long); and, between its first and last moment above a tenth, how many steps fall below a twentieth, four
// or more in a row (20 ms): a gap, as between two notes (gaps; a low voice dips for a moment between the throat's beats,
// and that is no gap). Its spectrum, over all of it that is above a third of its loudest, 80 to 5000 Hz: how flat (flat:
// 1 is breath, a clean note is near 0), and how sharp its sharpest peak is against the pitches about it, the middle of
// that over each 93 ms of it (sharp: a note's is high); the same over each 23 ms (sharp5), for a short knock or blow.
// What plays in it: the kind of each oscillator (osc: a note is one; a knock or a breath has none). And its strongest
// pitches over its first .37 s, from 200 Hz up, each at least 80 Hz from the others (pitches, in Hz, low to high: one
// note's are each a whole number of times the lowest; a blade's or an anvil's are not)
(async all => {
  const keep = [AC, master, sfxHush], out = {}, R = 22050; sfxHush = true;
  const fft = (re, im) => { const n = re.length;
    for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
    for (let len = 2; len <= n; len <<= 1) { const h = len >> 1, a = -2 * Math.PI / len;
      for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k), p = i + k, q = p + h, xr = re[q] * c - im[q] * s, xi = re[q] * s + im[q] * c; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; } } };
  const power = (d, i, N) => { const re = new Float64Array(N), im = new Float64Array(N), Q = new Float64Array(N / 2);
    for (let j = 0; j < N && i + j < d.length; j++) re[j] = d[i + j] * (.5 - .5 * Math.cos(2 * Math.PI * j / N)); fft(re, im); for (let k = 0; k < N / 2; k++) Q[k] = re[k] * re[k] + im[k] * im[k]; return Q; };
  const spec = (d, peak, N, span) => { const P = new Float64Array(N / 2), a = Math.max(1, Math.round(80 * N / R)), b = Math.round(5000 * N / R), sharp = []; let w = 0;
    for (let i = 0; i + N <= d.length; i += N / 2) { let s = 0; for (let j = i; j < i + N; j++) s += d[j] * d[j]; if (Math.sqrt(s / N) < peak / 3) continue; w++;
      const Q = power(d, i, N); for (let k = 0; k < N / 2; k++) P[k] += Q[k];
      let hi = 0; for (let k = a; k < b; k++) { const L = []; for (let j = k - span; j <= k + span; j++) if (Math.abs(j - k) > 2 && j > 0 && j < N / 2) L.push(Q[j]); L.sort((x, y) => x - y); hi = Math.max(hi, Q[k] / (L[L.length >> 1] || 1e-30)); } sharp.push(hi); }
    let lg = 0, m = 0; for (let k = a; k < b; k++) { lg += Math.log(P[k] + 1e-30); m += P[k]; } sharp.sort((x, y) => x - y);
    return w ? [+(Math.exp(lg / (b - a)) / (m / (b - a))).toFixed(4), Math.round(sharp[sharp.length >> 1])] : [0, 0]; };
  const pitches = (d, from) => { const N = 8192, P = power(d, from, N), lo = Math.ceil(200 * N / R), hi = Math.floor(10000 * N / R), pk = [], got = [];
    for (let k = lo; k < hi; k++) { let top = P[k] > 0; for (let j = k - 4; j <= k + 4 && top; j++) if (j !== k && P[j] >= P[k]) top = false; if (top) pk.push(k); }
    pk.sort((x, y) => P[y] - P[x]); for (const k of pk) { if (got.length >= 4) break; if (got.every(g => Math.abs(g - k) * R / N > 80)) got.push(k); }
    return got.map(k => Math.round(k * R / N)).sort((x, y) => x - y); };
  try {
    for (const [k, play] of all) {
      const O = new OfflineAudioContext(1, R * 3, R), osc = [], mk = O.createOscillator.bind(O); O.createOscillator = () => { const o = mk(); osc.push(o); return o; };
      AC = O; master = O.createGain(); master.connect(O.destination);
      if (!noiseBuf) { noiseBuf = O.createBuffer(1, R, R); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      let err = null; try { play(); } catch (e) { err = String(e); }
      const d = (await O.startRendering()).getChannelData(0), win = Math.round(R * .005), env = [];
      for (let i = 0; i + win <= d.length; i += win) { let s = 0; for (let j = i; j < i + win; j++) s += d[j] * d[j]; env.push(Math.sqrt(s / win)); }
      const peak = Math.max(...env), a = env.findIndex(v => v > peak * .1), z = env.length - 1 - [...env].reverse().findIndex(v => v > peak * .1);
      out[k] = { err, peak: +peak.toFixed(4), at: +(env.indexOf(peak) * .005).toFixed(3), first: +(Math.max(...env.slice(0, 4)) / (peak || 1)).toFixed(3),
        rise: +((env.findIndex(v => v >= peak * .5) - a) * .005).toFixed(3), long: +((z - a) * .005).toFixed(2), gaps: env.slice(a, z + 1).map(v => v < peak * .05).reduce((g, lo, i, L) => g + (lo && (L.slice(Math.max(0, i - 3), i + 4).join().includes('true,true,true,true')) ? 1 : 0), 0), osc: osc.map(o => o.type) };
      [out[k].flat, out[k].sharp] = spec(d, peak, 2048, 20); out[k].sharp5 = spec(d, peak, 512, 10)[1]; out[k].pitches = pitches(d, Math.max(0, a) * win);
    }
  } finally { AC = keep[0]; master = keep[1]; sfxHush = keep[2]; }
  return out; })
