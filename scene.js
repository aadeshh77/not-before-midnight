/* The picture: a town under a moon that is a clock, and an owl sitting on a letter. */
const Scene = (() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = $('#hero'), perch = $('#perch'), rootStyle = document.documentElement.style;
  const sleep = ms => new Promise(r => setTimeout(r, ms / speed));
  const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let speed = 1;

  /* ---- everything that moves is a number in P, and to() glides it ---- */
  const REST = { lid: .3, gx: 0, gy: 0, turn: 0, tilt: 0, bob: 0, wl: 0, wr: 0, wls: 1, wrs: 1, ox: 0, oy: 0, orot: 0, sq: 1, puff: 1, ex: 0, ey: 0, er: -2, es: 1, spread: 0, flap: 0, flapT: 0, slip: 0, wax: 1, h: 0, m: 0, halo: 1, gone: 0 };
  const P = { ...REST }, runs = {};
  const io = t => t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2, out = t => 1 - (1 - t) ** 3;
  const back = t => 1 + 2.2 * ((t - 1) ** 3) + 1.2 * ((t - 1) ** 2), lin = t => t;
  function to(key, val, ms = 300, ease = io) {
    runs[key]?.done();
    return new Promise(done => { runs[key] = { from: P[key], val, ms: Math.max(1, (calm.matches ? 1 : ms) / speed), ease, t0: performance.now(), done }; });
  }
  const all = (o, ms, ease) => Promise.all(Object.entries(o).map(([k, v]) => to(k, v, ms, ease)));
  function step(now) {
    for (const k in runs) {
      const r = runs[k], t = clamp((now - r.t0) / r.ms, 0, 1);
      P[k] = r.from + (r.val - r.from) * r.ease(t);
      if (t === 1) { delete runs[k]; r.done(); }
    }
  }

  /* ---- town ---- */
  let batches = [];
  {
    let s = 11; const r = (a, b) => { s = (s * 16807) % 2147483647; return a + (s / 2147483647) * (b - a); };
    const wins = [];
    const row = (x0, x1, y, hmin, hmax, fill, winSize) => {
      let o = '', x = x0;
      while (x < x1) {
        const w = r(84, 150), h = r(hmin, hmax), pk = r(34, 66), e = 9;
        o += `<path d="M${x} 460V${y - h}L${x + w / 2} ${y - h - pk}L${x + w} ${y - h}V460Z" fill="var(--${fill})"/>`;
        o += `<path d="M${x - e} ${y - h + 7}L${x + w / 2} ${y - h - pk - 9}L${x + w + e} ${y - h + 7}Q${x + w} ${y - h + 15} ${x + w - 9} ${y - h + 7}L${x + w / 2} ${y - h - pk + 11}L${x + 9} ${y - h + 7}Q${x} ${y - h + 15} ${x - e} ${y - h + 7}Z" fill="var(--cap)"/>`;
        const n = Math.max(1, Math.floor(w / 46));
        for (let i = 0; i < n; i++) if (r(0, 1) > .22) { const wx = x + (w / (n + 1)) * (i + 1); wins.push(wx); o += `<rect class="win" x="${(wx - winSize / 2).toFixed(1)}" y="${(y - h + 24).toFixed(1)}" width="${winSize}" height="${winSize * 1.35}" rx="1.500"/>`; }
        x += w + r(-8, 16);
      }
      return o;
    };
    const spire = x => `<path d="M${x - 32} 460V-196H${x + 32}V460Z" fill="var(--far)"/><path d="M${x - 40} -192L${x} -330L${x + 40} -192Z" fill="var(--far)"/><path d="M${x - 40} -192L${x} -330L${x + 5} -308L${x - 22} -192Q${x - 32} -182 ${x - 40} -192Z" fill="var(--cap)"/><path d="M${x} -328V-356M${x - 8} -346H${x + 8}" stroke="var(--far)" stroke-width="4"/><rect class="win" x="${x - 9}" y="-168" width="18" height="30" rx="9"/>`;
    $('#town').innerHTML = row(-2300, 2300, -40, 60, 130, 'far', 11) + spire(-420) + spire(1010) + row(-2340, 2300, 40, 60, 118, 'near', 14);
    const els = [...document.querySelectorAll('.win')];
    batches = Array.from({ length: 12 }, (_, b) => els.filter((_, i) => (i * 7) % 12 === b));
    $('#ticks').innerHTML = Array.from({ length: 12 }, (_, i) => `<path d="M0 -166V${i % 3 ? -156 : -146}" stroke-width="${i % 3 ? 4 : 8}" transform="rotate(${i * 30})"/>`).join('');
  }
  const lights = n => batches.forEach((b, i) => b.forEach((w, j) => w.classList.toggle('on', i < n || (n === 0 && (i === 3 || i === 8) && j % 3 < 2))));

  /* ---- seals ---- */
  const SEALS = {
    moon: ['Moon', '<path d="M5 -14A14.500 14.500 0 1 0 13 8A12 12 0 0 1 5 -14Z"/>'],
    star: ['Star', '<path d="M0 -15L4.200 -5L15 -4.300L6.700 2.600L9.400 13L0 7.300L-9.400 13L-6.700 2.600L-15 -4.300L-4.200 -5Z"/>'],
    heart: ['Heart', '<path d="M0 13C-20 0 -14 -13 -6.500 -12.500C-2.500 -12 -.5 -9 0 -7C.5 -9 2.500 -12 6.500 -12.500C14 -13 20 0 0 13Z"/>'],
    snow: ['Snowflake', '<path d="M0 -14V14M-12 -7L12 7M-12 7L12 -7M-4 -12L0 -8L4 -12M-4 12L0 8L4 12M-12 -2L-7 -4L-8 -9.500M12 2L7 4L8 9.500M-12 2L-7 4L-8 9.500M12 -2L7 -4L8 -9.500" fill="none" stroke-width="2.600" stroke-linecap="round" style="stroke:currentColor"/>'],
    initial: ['Your initial', '']
  };
  const mark = (seal, from) => {
    if (seal !== 'initial' && SEALS[seal]) return SEALS[seal][1];
    const t = document.createElement('i'); t.textContent = [...(from.trim() || 'A')][0].toUpperCase();
    return `<text y="8.500">${t.innerHTML}</text>`;
  };
  let lastSeal = '';
  function seal(kind, from = '', press = true) {
    const m = mark(kind, from); if (m === lastSeal) return; lastSeal = m;
    $('#emblem').innerHTML = m; $('#emblem').style.color = '#c22c25';
    if (press) { P.wax = 1.35; to('wax', 1, 420, back); }
  }

  /* ---- sky: d is 0 at dusk and 1 at midnight ---- */
  const SKY = { top: ['#1c4a5c', '#04161e'], mid: ['#4c8b92', '#0a3341'], low: ['#f2b59b', '#256a73'], far: ['#5f959a', '#164a55'], near: ['#2f6773', '#0a2c38'], cap: ['#f3e6df', '#8fb9bf'], snow: ['#f4f5f2', '#e3eeee'], snow2: ['#e6edec', '#d2e2e3'] };
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  let darkNow = -1, dark = .5;
  function setDark(d) {
    dark = clamp(d, 0, 1); if (Math.abs(dark - darkNow) < .004) return; darkNow = dark;
    for (const k in SKY) { const [a, b] = SKY[k].map(hex); rootStyle.setProperty('--' + k, `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * dark)).join()})`); }
  }
  // hands: minutes past 12, always travelling the short way round
  let handMin = null;
  function clock(min, ms = 0) {
    if (min === handMin) return; handMin = min;
    const near = (cur, want) => cur + ((want - cur) % 360 + 540) % 360 - 180;
    to('h', near(P.h, (min / 720) * 360), ms); to('m', near(P.m, (min % 60) * 6), ms);
  }

  /* ---- where the owl sits ---- */
  let at = { x: 0, y: 0, s: 1 }, W = 0, H = 0, mode = 'write';
  function place(m = mode, glide = true) {
    mode = m; W = hero.clientWidth; H = innerHeight;
    const wide = W >= 900, split = wide && (m === 'write' || m === 'sealed');
    let x = W / 2, ridge = .52, room = .5, fit = 480;
    if (m === 'write' || m === 'sealed') { ridge = wide ? .6 : .42; room = wide ? .57 : .43; if (split) x = W * .285; }
    if (m === 'show') { ridge = .9; room = .56; }
    if (m === 'ready') { ridge = .8; room = .56; }
    if (m === 'letter') { ridge = 1.25; room = .56; }
    const s = Math.min(H * room / 655, (split ? W * .54 : W) / fit, 1.35);
    at = { x: x - (split ? 0 : 26 * s * (W < 600 ? 1 : 0)), y: H * ridge, s };
    hero.classList.toggle('moving', glide && !calm.matches);
    perch.style.transform = `translate(${at.x}px,${at.y}px) scale(${s})`;
    if (m !== 'show' && m !== 'letter') rootStyle.setProperty('--ridge', at.y + 'px');
    const k = $('#knock').style; k.left = at.x - 125 * s + 'px'; k.top = at.y - 400 * s + 'px'; k.width = 250 * s + 'px'; k.height = 410 * s + 'px';
    size(); if (words) spell(words, true);
  }

  /* ---- canvases ---- */
  const A = $('#stars'), a = A.getContext('2d'), B = $('#snow'), b = B.getContext('2d');
  let dpr = 1;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    for (const c of [A, B]) { const w = Math.round(W * dpr), h = Math.round(H * dpr); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  }
  const stars = Array.from({ length: 190 }, () => ({ u: Math.random(), v: Math.random() ** 1.5 * .72, r: rnd(.6, 1.7), p: rnd(0, 6.3), x: null, y: null, go: null }));
  const flakes = Array.from({ length: 80 }, () => ({ u: Math.random(), v: Math.random(), r: rnd(1, 3), s: rnd(.018, .05), p: rnd(0, 6.3) }));
  let sparks = [], rockets = [], glows = [], words = '', spelled = 0, shine = null;

  // gather the stars into words
  function spell(text, still = false) {
    words = text; const now = performance.now();
    if (!text) { shine = null; for (const s of stars) s.go = null; for (let i = stars.length; i--;) if (stars[i].extra) stars.splice(i, 1); return; }
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });
    let fs = Math.min(H * .19, 190); const font = () => `700 ${fs}px Kalam, "Kohinoor Devanagari", "Noto Sans Devanagari", cursive`;
    x.font = font(); const w0 = x.measureText(text).width, max = Math.min(W * .88, 900); if (w0 > max) fs *= max / w0;
    c.width = Math.ceil(max + 40); c.height = Math.ceil(fs * 1.9); x.font = font(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height / 2);
    const d = x.getImageData(0, 0, c.width, c.height).data; let pts = [], gap = Math.max(2.4, fs / 34);
    for (let tries = 0; tries < 12; tries++) {
      pts = [];
      for (let py = 0; py < c.height; py += gap) for (let px = (Math.round(py / gap) % 2) * gap / 2; px < c.width; px += gap) if (d[((py | 0) * c.width + (px | 0)) * 4 + 3] > 120) pts.push([px, py]);
      if (pts.length <= 1300) break; gap *= 1.15;
    }
    while (stars.length < pts.length + 70) stars.push({ u: Math.random(), v: Math.random() * .6, r: rnd(.7, 1.6), p: rnd(0, 6.3), x: rnd(0, W), y: rnd(-.1, .6) * H, go: null, extra: 1 });
    pts.sort(() => Math.random() - .5);
    const ox = W / 2 - c.width / 2, oy = H * .205 - c.height / 2 + 10, dot = clamp(gap * .4, .9, 2.6), j = gap * .24;
    const g = document.createElement('canvas'), q = g.getContext('2d'), pad = fs * .5; g.width = c.width + pad * 2; g.height = c.height + pad * 2;
    q.font = font(); q.textAlign = 'center'; q.textBaseline = 'middle'; q.shadowColor = '#ffe2cf'; q.shadowBlur = fs * .24; q.shadowOffsetX = 4000; q.fillText(text, g.width / 2 - 4000, g.height / 2); q.shadowBlur = fs * .07; q.globalAlpha = .55; q.fillText(text, g.width / 2 - 4000, g.height / 2);
    shine = { g, x: ox - pad, y: oy - pad, from: still ? now - 5000 : now + 1100 / speed };
    stars.forEach((s, i) => { const p = pts[i]; s.go = p ? { x: ox + p[0] + rnd(-j, j), y: oy + p[1] + rnd(-j, j), fx: s.x ?? s.u * W, fy: s.y ?? s.v * H, t0: now + (still ? 0 : rnd(0, 700)), ms: still || calm.matches ? 1 : rnd(900, 1500) / speed, r: dot * rnd(.7, 1.25), flare: i % 46 === 0 } : null; });
    spelled = now;
  }
  const COL = ['#ffffff', '#ff6a58', '#ffc9ab', '#a9e6e6', '#ff8f7c'];
  function burst(x, y, big = 1) {
    if (calm.matches || sparks.length > 1300) return;
    const c = COL[Math.random() * COL.length | 0], c2 = COL[Math.random() * COL.length | 0], n = Math.round(rnd(70, 100) * big), v = rnd(210, 320) * big * clamp(W / 900, .62, 1), ring = Math.random() < .3;
    glows.push({ x, y, c, t: 0, r: v * 1.2 });
    for (let i = 0; i < n; i++) { const g = (i / n) * 6.283 + rnd(-.05, .05), q = ring ? v : v * Math.sqrt(rnd(.05, 1)); sparks.push({ x, y, vx: Math.cos(g) * q, vy: Math.sin(g) * q, t: 0, life: rnd(1.3, 2.4), c: i % 3 ? c : c2 }); }
    api.onpop?.(big);
  }
  function rocket(big = 1) {
    if (calm.matches) return;
    const x = W * rnd(.08, .92); rockets.push({ x, y: at.y - 40 * at.s, vx: rnd(-20, 20), ty: H * rnd(.1, .5), big });
  }

  /* ---- drawing ---- */
  const el = id => document.getElementById(id);
  const G = Object.fromEntries(['hh', 'mh', 'halo', 'env', 'flapO', 'flapC', 'slip', 'waxIn', 'shade', 'owl', 'owlIn', 'spread', 'spL', 'spR', 'wingL', 'wingR', 'toes', 'head', 'face', 'nape', 'puL', 'puR', 'lidL', 'lidR'].map(i => [i, el(i)]));
  const T = (g, v) => g.setAttribute('transform', v);
  let look = null, blink = 0, nextBlink = 2000, flying = false, wink = 0;
  function draw(now) {
    T(G.hh, `rotate(${P.h})`); T(G.mh, `rotate(${P.m})`); T(G.halo, `scale(${P.halo})`);
    const breath = calm.matches ? 0 : Math.sin(now / 900) * .5 + .5;
    T(G.env, `translate(${P.ex} ${P.ey}) rotate(${P.er}) scale(${P.es})`);
    T(G.flapC, `translate(0 -146) scale(1 ${Math.max(0, 1 - P.flapT * 2).toFixed(3)})`);
    T(G.flapO, `translate(0 -146) scale(1 ${Math.max(0, P.flapT * 2 - 1).toFixed(3)})`);
    T(G.slip, `translate(0 ${-P.slip * 104})`); T(G.waxIn, `scale(${P.wax})`);
    G.shade.setAttribute('cx', P.ex + 14); T(G.shade, `translate(${P.ex + 14} 9) scale(${1 + P.ey / 400}) translate(${-P.ex - 14} -9)`);
    if (P.gone >= 1) { G.owl.style.display = 'none'; return; }
    G.owl.style.display = '';
    T(G.owl, `translate(${P.ex + P.ox} ${P.ey - 146 * P.es + P.oy}) rotate(${P.er * .5 + P.orot})`);
    T(G.owlIn, `scale(${(P.puff * (2 - P.sq)).toFixed(3)} ${(P.puff * P.sq * (1 + breath * .012)).toFixed(3)})`);
    const fl = Math.sin(P.flap);
    G.spread.setAttribute('opacity', P.spread); G.wingL.setAttribute('opacity', 1 - P.spread); G.wingR.setAttribute('opacity', 1 - P.spread);
    T(G.spL, `translate(-46 -140) rotate(${fl * 34}) scale(${.3 + P.spread * .7})`); T(G.spR, `translate(46 -140) rotate(${-fl * 34}) scale(${.3 + P.spread * .7})`);
    T(G.wingL, `translate(-60 -148) rotate(${P.wl}) scale(${P.wls})`); T(G.wingR, `translate(60 -148) rotate(${P.wr}) scale(${P.wrs})`);
    // the head: gaze, tilt, and a turn that shows the back of it
    let gx = P.gx, gy = P.gy;
    if (look && P.lid < .9) { const hx = at.x + (P.ex + P.ox) * at.s, hy = at.y - 350 * at.s, dx = look.x - hx, dy = look.y - hy, l = Math.hypot(dx, dy) || 1, q = Math.min(1, l / 140); gx += dx / l * q; gy += dy / l * q; }
    draw.gx = (draw.gx || 0) + (gx - (draw.gx || 0)) * .16; draw.gy = (draw.gy || 0) + (gy - (draw.gy || 0)) * .16;
    const c = Math.cos(P.turn * Math.PI);
    T(G.head, `translate(${draw.gx * 5} ${draw.gy * 4 + P.bob + breath * -1.500}) rotate(${P.tilt + draw.gx * 3})`);
    const facing = c >= 0; G.face.style.display = facing ? '' : 'none'; G.nape.style.display = facing ? 'none' : '';
    T(G.face, `translate(${Math.sin(P.turn * Math.PI) * 40} 0) scale(${Math.max(.02, c).toFixed(3)} 1)`);
    T(G.puL, `translate(${draw.gx * 5.500} ${draw.gy * 5})`); T(G.puR, `translate(${draw.gx * 5.500} ${draw.gy * 5})`);
    if (now > nextBlink) { blink = now; nextBlink = now + rnd(2600, 6500); }
    const bl = calm.matches ? 0 : Math.max(0, 1 - Math.abs(now - blink - 90) / 90), lid = Math.max(P.lid, bl);
    T(G.lidL, `translate(0 ${-24 + lid * 34})`); T(G.lidR, `translate(0 ${-24 + Math.max(0, lid - wink) * 34})`);
  }
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    step(now); if (flying) P.flap += dt * 15;
    if (scrollY > H * 1.1) return;
    draw(now);
    // stars, words, fireworks
    a.setTransform(dpr, 0, 0, dpr, 0, 0); a.clearRect(0, 0, W, H);
    if (shine) { a.globalAlpha = clamp((now - shine.from) / 900, 0, 1) * (calm.matches ? .75 : .7 + .08 * Math.sin(now / 500)); a.drawImage(shine.g, shine.x, shine.y); }
    a.fillStyle = '#fff';
    const vis = .25 + dark * .75;
    for (const s of stars) {
      let x = s.u * W, y = s.v * H, r = s.r, al = vis * (calm.matches ? .8 : .55 + .45 * Math.sin(now / 700 + s.p));
      if (s.go) {
        const t = io(clamp((now - s.go.t0) / s.go.ms, 0, 1)); x = s.go.fx + (s.go.x - s.go.fx) * t; y = s.go.fy + (s.go.y - s.go.fy) * t - Math.sin(t * Math.PI) * 30;
        r = s.r + (s.go.r - s.r) * t; al = al + ((calm.matches ? 1 : .82 + .18 * Math.sin(now / 260 + s.p * 3)) - al) * t;
      } else if (s.x != null) { s.x += (x - s.x) * .04; s.y += (y - s.y) * .04; x = s.x; y = s.y; }
      s.x = x; s.y = y; a.globalAlpha = al; a.beginPath(); a.arc(x, y, r, 0, 6.3); a.fill();
    }
    if (words) { a.strokeStyle = '#fff'; a.lineWidth = 1.2; for (const s of stars) if (s.go?.flare && now > s.go.t0 + s.go.ms) { const f = s.go.r * (5 + (calm.matches ? 0 : 3 * Math.sin(now / 420 + s.p * 5))); a.globalAlpha = .85; a.beginPath(); a.moveTo(s.x - f, s.y); a.lineTo(s.x + f, s.y); a.moveTo(s.x, s.y - f); a.lineTo(s.x, s.y + f); a.stroke(); } }
    a.globalCompositeOperation = 'lighter';
    for (const g of glows) { g.t += dt; const q = 1 - g.t / .7; if (q > 0) { const f = a.createRadialGradient(g.x, g.y, 0, g.x, g.y, g.r); f.addColorStop(0, g.c); f.addColorStop(1, 'transparent'); a.globalAlpha = q * .42; a.fillStyle = f; a.fillRect(g.x - g.r, g.y - g.r, g.r * 2, g.r * 2); } }
    glows = glows.filter(g => g.t < .7);
    a.lineCap = 'round';
    for (const r of rockets) { r.y += (r.ty - r.y) * Math.min(1, dt * 3.4) - 30 * dt; r.x += r.vx * dt; a.globalAlpha = .9; a.strokeStyle = '#ffe3d1'; a.lineWidth = 2; a.beginPath(); a.moveTo(r.x, r.y); a.lineTo(r.x - r.vx * .06, r.y + 16); a.stroke(); if (r.y < r.ty + 14) { r.off = 1; burst(r.x, r.y, r.big); } }
    rockets = rockets.filter(r => !r.off);
    for (const s of sparks) { s.t += dt; const k = 1 - 1.5 * dt; s.vx *= k; s.vy = s.vy * k + 62 * dt; const x = s.x, y = s.y; s.x += s.vx * dt; s.y += s.vy * dt; a.globalAlpha = Math.max(0, 1 - (s.t / s.life) ** 2); a.strokeStyle = s.c; a.lineWidth = 2.8; a.beginPath(); a.moveTo(x - s.vx * .075, y - s.vy * .075); a.lineTo(s.x, s.y); a.stroke(); }
    sparks = sparks.filter(s => s.t < s.life);
    a.globalCompositeOperation = 'source-over'; a.globalAlpha = 1;
    // snow
    b.setTransform(dpr, 0, 0, dpr, 0, 0); b.clearRect(0, 0, W, H);
    if (!calm.matches) {
      b.fillStyle = '#fff'; b.globalAlpha = .75; const n = W < 700 ? 40 : flakes.length;
      for (let i = 0; i < n; i++) { const f = flakes[i]; f.v += f.s * dt * 1.4; if (f.v > 1.02) { f.v = -.02; f.u = Math.random(); } b.beginPath(); b.arc(f.u * W + Math.sin(now / 1500 + f.p) * 16, f.v * H, f.r, 0, 6.3); b.fill(); }
    }
  }

  /* ---- what the owl does when you try the envelope ---- */
  const NO = {
    async peek() { await to('lid', 1, 160); wink = 1; await all({ tilt: 6 }, 300); await sleep(900); wink = 0; await to('tilt', 0, 300); },
    async wing() { await all({ wr: 38, wrs: 1.42, lid: .55, tilt: -6 }, 380, back); await sleep(850); await all({ wr: 0, wrs: 1, tilt: 0 }, 360); },
    async stomp() { await to('oy', -56, 190, out); await to('oy', 0, 150, t => t * t); all({ sq: .78, es: .955 }, 70); await sleep(130); await all({ sq: 1, es: 1 }, 420, back); },
    async turn() { await to('turn', 1, 420); await sleep(1100); await to('turn', 0, 420); },
    async scoot() { const d = (look && look.x > at.x + P.ex * at.s ? -1 : 1) * Math.min(120, W / at.s * .16); to('er', d > 0 ? 5 : -7, 200); await to('ex', d, 340, back); await sleep(900); to('er', -2, 500); await to('ex', 0, 700); },
    async puffup() { await all({ puff: 1.2, lid: 0 }, 260, back); await sleep(800); await to('puff', 1, 420); },
    async nod() { for (const v of [14, -14, 14, -14, 0]) await to('tilt', v, 150); },
    async lift() { all({ wl: 52, wr: -52, lid: 0 }, 260, back); all({ oy: -70, ey: -70 }, 420, back); await sleep(1000); all({ wl: 0, wr: 0 }, 300); await all({ oy: 0, ey: 0 }, 260, t => t * t); }
  };
  let acting = null;
  async function refuse(name) { if (acting) return acting; acting = NO[name]().then(() => to('lid', restLid, 500)).finally(() => { acting = null; }); return acting; }
  let restLid = .3; const mood = l => { restLid = l; if (!acting) to('lid', l, 700); };

  async function flyOff() {
    to('lid', 0, 150); await all({ sq: .84, puff: 1.06 }, 260); all({ sq: 1.06 }, 200); flying = true;
    await all({ spread: 1, oy: -30 }, 330, out); G.toes.style.opacity = 0;
    const dir = W > 700 ? 1 : .7; to('orot', 12, 700);
    to('ox', 620 * dir, 2300, t => t ** 1.7); await to('oy', -1000, 2300, t => t ** 1.35);
    flying = false; P.gone = 1;
  }
  async function openEnvelope() {
    await all({ wax: 0 }, 260, t => t * t); await to('flapT', 1, 620); await to('slip', 1, 620, out); await sleep(160);
  }
  function reset(gone = false) {
    for (const k in runs) { const r = runs[k]; delete runs[k]; r.done(); }
    const { h, m } = P; Object.assign(P, REST, { h, m, lid: restLid, gone: gone ? 1 : 0 }); handMin = null; flying = false; wink = 0; G.toes.style.opacity = ''; spell(''); sparks = []; rockets = [];
  }
  // the envelope slides under the owl when the letter is handed over
  async function receive() {
    P.ex = 0; all({ oy: -110, wl: 46, wr: -46, lid: 0 }, 1); P.ey = 190; P.es = .8; await sleep(30);
    to('es', 1, 620, out); await to('ey', 0, 620, back); all({ wl: 0, wr: 0 }, 260); await to('oy', 0, 240, t => t * t);
    to('sq', .8, 80); await sleep(90); await to('sq', 1, 420, back); to('lid', restLid, 900);
  }

  addEventListener('pointermove', e => { look = { x: e.clientX, y: e.clientY + scrollY }; }, { passive: true });
  document.addEventListener('focusin', e => { if (e.target.closest('form')) { const r = e.target.getBoundingClientRect(); look = { x: r.left + 40, y: r.top + scrollY + 10 }; } });
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => place(mode, false), 60); });
  requestAnimationFrame(frame);

  const api = { place, refuse, NO: Object.keys(NO), mood, lights, seal, SEALS, setDark, clock, spell, rocket, burst, flyOff, openEnvelope, reset, receive, to, sleep, onpop: null, set speed(v) { speed = v; }, get speed() { return speed; }, calm };
  return api;
})();
