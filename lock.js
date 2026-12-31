/* The lock.
   A letter is encrypted to a future "round" of drand, a public randomness beacon run by
   the League of Entropy. The key for that round does not exist anywhere until the moment
   it is published, so nobody can read the letter early: not the reader, not the sender. */
const Lock = (() => {
  'use strict';
  const CHAIN = {
    public_key: '83cf0f2896adee7eb8b5f01fcad3912212c437e0073e911fb90022d3e760183c8c4b450b6a0a6c3ac6a5776a2d1064510d1fec758c921cc22b0e17e63aaf4bcb5ed66304de9cf809bd274ca73bab4af5a6e9c76a4bc09e76eae8991ef5ece45a',
    period: 3,
    genesis_time: 1692803367,
    hash: '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971',
    groupHash: 'f477d5c89f21a17c863a7f937c6a6d15859414d2be09cd448d4279af331c5d3e',
    schemeID: 'bls-unchained-g1-rfc9380',
    metadata: { beaconID: 'quicknet' }
  };
  const HOSTS = ['https://api.drand.sh', 'https://drand.cloudflare.com', 'https://api2.drand.sh', 'https://api3.drand.sh'];

  /* ---- beacon ---- */
  async function ask(path) {
    const one = async (host, wait) => {
      await new Promise(r => setTimeout(r, wait));
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), 7000);
      try {
        const r = await fetch(`${host}/${CHAIN.hash}/public/${path}`, { signal: stop.signal, cache: 'no-store' });
        if (!r.ok) throw new Error(`${host} said ${r.status}`);
        return await r.json();
      } finally { clearTimeout(t); }
    };
    return Promise.any(HOSTS.map((h, i) => one(h, i * 500)));
  }
  const client = {
    options: { disableBeaconVerification: false, noCache: false, chainVerificationParams: { chainHash: CHAIN.hash, publicKey: CHAIN.public_key } },
    chain: () => ({ baseUrl: HOSTS[0], info: async () => CHAIN }),
    get: round => ask(round),
    latest: () => ask('latest')
  };
  // first round published at or after this moment, so a letter is never early
  const roundFor = ms => Math.ceil((ms / 1000 - CHAIN.genesis_time) / CHAIN.period) + 1;
  // how far this device's clock is from real time, in ms (0 if it is close enough or offline)
  async function skew() {
    const b = await client.latest();
    const real = (CHAIN.genesis_time + (b.round - 1) * CHAIN.period + CHAIN.period / 2) * 1000;
    const d = real - Date.now();
    return Math.abs(d) > 20000 ? d : 0;
  }

  /* ---- bytes ---- */
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = u => { let s = ''; for (const c of u) s += String.fromCharCode(c); return btoa(s); };
  const to64 = u => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const from64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const pipe = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
  async function pack(text) {
    const raw = enc.encode(text);
    let out = raw, flag = 0;
    if (typeof CompressionStream !== 'undefined') {
      try { const z = await pipe(raw, new CompressionStream('deflate-raw')); if (z.length < raw.length) { out = z; flag = 1; } } catch { /* keep raw */ }
    }
    const u = new Uint8Array(out.length + 1); u[0] = flag; u.set(out, 1); return u;
  }
  async function unpack(u) {
    const body = u.slice(1);
    return dec.decode(u[0] ? await pipe(body, new DecompressionStream('deflate-raw')) : body);
  }

  /* ---- letters ---- */
  const HEAD = '-----BEGIN AGE ENCRYPTED FILE-----', FOOT = '-----END AGE ENCRYPTED FILE-----';
  // The envelope (names, time, seal) is readable. The letter inside is not.
  async function seal({ at, tz, to, from, seal: stamp, text }) {
    const armor = await Tlock.encrypt(roundFor(at), await pack(text), client);
    const body = armor.replace(HEAD, '').replace(FOOT, '').replace(/\s+/g, '');
    return `${to64(enc.encode(JSON.stringify([1, Math.round(at / 1000), tz, to, from, stamp])))}.${to64(from64(body))}`;
  }
  function envelope(hash) {
    const [head, body] = hash.split('.');
    const [v, t, tz, to, from, stamp] = JSON.parse(dec.decode(from64(head)));
    if (v !== 1 || !(t > 0) || typeof to !== 'string' || typeof from !== 'string' || !body || body.length < 200) throw new Error('not a letter');
    return { at: t * 1000, tz: String(tz), to, from, seal: String(stamp), body, id: body.slice(-16) };
  }
  async function open(env) {
    const rows = b64(from64(env.body)).match(/.{1,64}/g).join('\n');
    return unpack(new Uint8Array(await Tlock.decrypt(`${HEAD}\n${rows}\n${FOOT}\n`, client)));
  }

  /* ---- midnight, anywhere ---- */
  const fmts = {};
  function parts(ms, tz) {
    const f = fmts[tz] ||= new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const o = {}; for (const p of f.formatToParts(ms)) o[p.type] = +p.value; return o;
  }
  const wall = (ms, tz) => { const p = parts(ms, tz); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second); };
  // the instant a calendar day ('2027-01-01') begins in a time zone
  function midnight(day, tz) {
    const [y, m, d] = day.split('-').map(Number), want = Date.UTC(y, m - 1, d);
    let t = want;
    for (let i = 0; i < 3; i++) t += want - wall(t, tz);
    // clocks that jump forward at midnight have no 00:00: take the first minute of that day
    while (wall(t, tz) < want) t += 9e5;
    while (wall(t - 9e5, tz) >= want) t -= 9e5;
    return t;
  }
  const iso = u => new Date(u).toISOString().slice(0, 10);
  const dayIn = (tz, plus = 0, now = Date.now()) => { const p = parts(now, tz); return iso(Date.UTC(p.year, p.month - 1, p.day + plus)); };

  return { seal, envelope, open, skew, midnight, dayIn, parts, roundFor };
})();
