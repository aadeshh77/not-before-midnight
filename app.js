(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const S = Scene, body = document.body, TITLE = document.title;
  const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem('nbm-' + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem('nbm-' + k, JSON.stringify(v)); } catch { /* private window */ } }
  };
  let skew = 0; const now = () => Date.now() + skew;

  /* ---- words for times and places ---- */
  const RENAMED = { Katmandu: 'Kathmandu', Calcutta: 'Kolkata', Rangoon: 'Yangon', Saigon: 'Ho Chi Minh City', Kiev: 'Kyiv', Dacca: 'Dhaka' };
  const city = tz => { const c = tz.split('/').pop().replace(/_/g, ' '); return RENAMED[c] || c; };
  const dayName = (ms, tz) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: tz }).format(ms);
  const timeName = (ms, tz) => new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz }).format(ms).replace(/\s?([AP])M/, (_, x) => ' ' + x.toLowerCase() + 'm');
  const newYear = (ms, tz) => { const p = Lock.parts(ms, tz); return p.month === 1 && p.day === 1 ? String(p.year) : ''; };
  const sameClock = (ms, x, y) => dayName(ms, x) + timeName(ms, x) === dayName(ms, y) + timeName(ms, y);

  /* ---- sound: made here, only after a tap ---- */
  let AC, on = store.get('sound', true);
  const wake = () => { if (!on) return; if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) AC = new C(); } if (AC?.state === 'suspended') AC.resume(); };
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  const ready = () => on && AC && AC.state === 'running';
  function tone(f, len, vol, { type = 'sine', to = f, wait = 0, soft = .01 } = {}) {
    if (!ready()) return; const t = AC.currentTime + wait, o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + soft); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + len + .05);
  }
  const bell = () => [[1, 3.4, .2], [2, 2.4, .1], [2.4, 1.8, .07], [3, 1.3, .05], [4.5, .8, .03]].forEach(([k, d, v]) => tone(196 * k, d, v, { soft: .006 }));
  const hoot = (k = 1) => { tone(370 * k, .22, .16, { to: 350 * k, soft: .05 }); tone(390 * k, .16, .13, { to: 380 * k, wait: .34, soft: .04 }); tone(385 * k, .55, .17, { to: 330 * k, wait: .52, soft: .06 }); };
  const thud = () => tone(120, .16, .25, { to: 55 });
  const rustle = (len = .3, vol = .1, freq = 2600) => {
    if (!ready()) return; const n = AC.sampleRate * len | 0, buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .6; g.gain.value = vol; s.connect(f).connect(g).connect(AC.destination); s.start();
  };
  S.onpop = big => { tone(rndf(70, 100), .4, .1 * big, { to: 38 }); rustle(.5, .07 * big, 1400); };
  function rndf(a, b) { return a + Math.random() * (b - a); }
  const paintSound = () => { $('#sound').textContent = on ? 'Sound on' : 'Sound off'; $('#sound').setAttribute('aria-pressed', on); };
  $('#sound').onclick = () => { on = !on; store.set('sound', on); paintSound(); if (on) { wake(); setTimeout(hoot, 80); } else AC?.suspend(); };
  paintSound();

  /* ---- modes ---- */
  let mode = '', run = 0;
  function show(m, glide = true) {
    mode = m; body.dataset.mode = m; S.place(m, glide);
    $('#knock').hidden = !(m === 'wait' || m === 'ready'); $('#skip').hidden = m !== 'show';
    $('#knockT').textContent = m === 'ready' ? 'Open the letter' : 'Try to open the letter';
    if (m !== 'write') scrollTo({ top: 0, behavior: 'instant' });
    if (m !== 'wait') document.title = TITLE;
  }
  const say = t => { $('#say').textContent = t; };
  // darker as midnight gets closer: dusk ten hours out, full night in the last hour
  const nightfall = left => S.setDark(1 - (left / 36e5 - 1) / 9);

  /* ================= writing ================= */
  const CITIES = { 'North America': 'America/Los_Angeles America/Denver America/Chicago America/New_York America/Toronto America/Halifax America/Mexico_City', 'South America': 'America/Bogota America/Lima America/Santiago America/Sao_Paulo America/Argentina/Buenos_Aires', 'Europe': 'Europe/London Europe/Lisbon Europe/Paris Europe/Berlin Europe/Madrid Europe/Rome Europe/Stockholm Europe/Athens Europe/Istanbul Europe/Moscow', 'Africa': 'Africa/Lagos Africa/Cairo Africa/Johannesburg Africa/Nairobi', 'Asia': 'Asia/Dubai Asia/Karachi Asia/Kolkata Asia/Kathmandu Asia/Dhaka Asia/Bangkok Asia/Jakarta Asia/Singapore Asia/Hong_Kong Asia/Shanghai Asia/Manila Asia/Seoul Asia/Tokyo', 'Oceania': 'Australia/Perth Australia/Brisbane Australia/Sydney Pacific/Auckland Pacific/Honolulu' };
  const F = { to: $('#to'), from: $('#from'), text: $('#text'), tz: $('#tz'), date: $('#date') };
  let draft = { to: '', from: '', text: '', day: '1', date: '', tz: HERE, seal: 'moon', ...store.get('draft', {}) };
  if (draft.seal === 'clock') draft.seal = 'moon'; // a draft saved by the laptop version, whose clock seal is not here
  {
    const opt = (v, t) => { const o = new Option(t, v); return o; }, group = (l, zs) => { const g = document.createElement('optgroup'); g.label = l; g.append(...zs.map(z => opt(z, city(z)))); return g; };
    F.tz.append(opt(HERE, `Same time as me (${city(HERE)})`));
    for (const [k, v] of Object.entries(CITIES)) F.tz.append(group(k, v.split(' ')));
    if (Intl.supportedValuesOf) { const g = group('Every time zone', []); g.append(...Intl.supportedValuesOf('timeZone').map(z => opt(z, z.replace(/_/g, ' ')))); F.tz.append(g); }
    $('#seals').innerHTML = Object.entries(S.SEALS).map(([k, [name, d]]) => `<label title="${name}"><input type="radio" name="seal" value="${k}" aria-label="${name}"><svg viewBox="-20 -20 40 40" aria-hidden="true">${d || '<text y="8.500">A</text>'}</svg></label>`).join('');
  }
  function drawDays() {
    const tz = draft.tz, ny = (() => { const p = Lock.parts(now(), tz); return `${p.year + 1}-01-01`; })();
    const d1 = Lock.dayIn(tz, 1, now()), d2 = Lock.dayIn(tz, 2, now());
    const list = [['1', d1 === ny ? 'Tonight, New Year' : 'Tonight'], ['2', d2 === ny ? 'Tomorrow, New Year' : 'Tomorrow night']];
    if (d1 !== ny && d2 !== ny) list.push(['ny', 'New Year']); else if (draft.day === 'ny') draft.day = d1 === ny ? '1' : '2';
    list.push(['pick', 'Pick a day']);
    $('#days').innerHTML = list.map(([v, t]) => `<label><input type="radio" name="day" value="${v}" ${v === draft.day ? 'checked' : ''}>${t}</label>`).join('');
    $('#dateRow').hidden = draft.day !== 'pick';
    F.date.min = d1; F.date.max = Lock.dayIn(tz, 730, now());
    if (draft.day === 'pick' && (!draft.date || draft.date < d1)) draft.date = d2;
    F.date.value = draft.date;
    return { 1: d1, 2: d2, ny, pick: draft.date }[draft.day];
  }
  const opensAt = () => { const d = drawDays(); return d ? Lock.midnight(d, draft.tz) : NaN; };
  function clockFor(tz) { const p = Lock.parts(now(), tz); return (p.hour % 12) * 60 + p.minute + p.second / 60; }
  function refresh(ms = 900) {
    const at = opensAt(), tz = draft.tz, who = draft.to.trim() || 'they';
    if (at > now()) {
      const mine = sameClock(at, tz, HERE) ? '' : ` For you that's ${timeName(at, HERE)} on ${dayName(at, HERE)}.`;
      $('#when').textContent = `${who === 'they' ? 'They' : who} can open it as ${dayName(at, tz)} begins in ${city(tz)}.${mine}`;
    } else $('#when').textContent = '';
    const p = Lock.parts(now(), tz); nightfall((24 - p.hour - p.minute / 60) * 36e5);
    S.clock(clockFor(tz), ms); S.seal(draft.seal, draft.from);
    const left = 4000 - draft.text.length; $('#left').hidden = left > 400; $('#left').textContent = `${left} characters left`;
    const ini = $('#seals input[value=initial]').nextElementSibling.querySelector('text'); ini.textContent = [...(draft.from.trim() || 'A')][0].toUpperCase();
  }
  const save = () => store.set('draft', draft);
  $('#write').addEventListener('input', e => {
    const t = e.target; $('#err').textContent = '';
    if (t.name === 'day') draft.day = t.value; else if (t.name === 'seal') draft.seal = t.value; else if (t.id in draft) draft[t.id] = t.value;
    if (t.id === 'date') { if (!t.value) return; }
    save(); refresh();
    if (t.name === 'day') $(`#days input[value="${draft.day}"]`)?.focus();
  });
  function write() {
    run++; S.speed = 1; S.reset(); S.lights(0); S.mood(.12); for (const k in F) if (k !== 'date') F[k].value = draft[k]; if (!F.tz.value) F.tz.value = draft.tz = HERE;
    $(`#seals input[value="${draft.seal}"]`).checked = true; show('write'); refresh(0);
  }

  /* ---- sealing ---- */
  let made = null;
  $('#write').addEventListener('submit', async e => {
    e.preventDefault();
    const fail = (m, f) => { $('#err').textContent = m; f?.focus(); S.refuse('nod'); };
    if (!draft.to.trim()) return fail('Who is it for? Add their name.', F.to);
    if (!draft.text.trim()) return fail('The letter is still empty.', F.text);
    if (!draft.from.trim()) return fail('Add your name so they know who it is from.', F.from);
    const at = opensAt(); if (!(at > now() + 5000)) return fail('Pick a day that is still to come.', draft.day === 'pick' ? F.date : null);
    const b = $('#give'); b.disabled = true; b.textContent = 'Locking it…'; await new Promise(r => setTimeout(r, 40));
    try {
      const L = { at, tz: draft.tz, to: draft.to.trim(), from: draft.from.trim(), seal: draft.seal, text: draft.text.replace(/\s+$/, '') };
      made = { ...L, link: location.href.split('#')[0] + '#' + await Lock.seal(L) };
      store.set('draft', { ...draft, text: '' }); // the link is now the only copy
      sealed(true);
    } catch (x) { console.error(x); fail('That did not lock. Please try again.'); }
    b.disabled = false; b.textContent = 'Give it to the owl';
  });
  function sealed(fresh) {
    run++; S.speed = 1; S.reset(); S.lights(0); S.seal(made.seal, made.from, false); S.mood(.45); S.clock(clockFor(made.tz), 0);
    $('#sealedT').textContent = `${made.to} can open it at midnight, as ${dayName(made.at, made.tz)} begins in ${city(made.tz)}. Until then nobody can open it, not even you.`;
    $('#link').value = made.link; $('#copy').textContent = 'Copy the link'; $('#share').hidden = !navigator.share;
    $('#local').hidden = !(location.protocol === 'file:' || /^(localhost|127\.|\[::1\]|0\.0\.0\.0)/.test(location.hostname));
    show('sealed'); if (fresh) { S.receive(); rustle(.4, .14); setTimeout(thud, 850); $('#sealed').focus({ preventScroll: true }); }
  }
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(made.link); } catch { $('#link').select(); document.execCommand('copy'); }
    $('#copy').textContent = 'Copied'; hoot(1.15); S.refuse('puffup'); setTimeout(() => { $('#copy').textContent = 'Copy the link'; }, 2200);
  };
  $('#share').onclick = () => navigator.share({ title: `A letter for ${made.to}`, text: `There's a letter for you, ${made.to}. An owl is sitting on it until midnight.`, url: made.link }).catch(() => {});
  $('#link').onfocus = e => e.target.select();
  $('#edit').onclick = write;
  $('#preview').onclick = () => wait({ ...made, preview: true, at: Date.now() + 8000 });
  $('#unpreview').onclick = $('#done').onclick = () => sealed(false);

  /* ================= waiting ================= */
  let env = null, tries = null, ticking = 0;
  const LINES = {
    peek: ['One eye opens. It knows what you are doing.', 'It was only pretending to sleep.'],
    wing: ['A wing comes down. That means no.', 'Wing. Again.'],
    stomp: ['It sits down harder.', 'The letter is now flatter.'],
    turn: ['It pretends you are not here.', 'You are talking to the back of an owl.'],
    scoot: ['It shuffles the letter out of reach.', 'It has moved. It can keep doing this.'],
    puffup: ['The owl is now bigger.', 'It is trying to look like two owls.'],
    nod: ['It shakes its head, slowly.', 'No. And also no.'],
    lift: ['It picks the letter up so you can see how closed it is.', 'Still sealed. It checked.']
  };
  const MILE = { 5: 'Five tries. The owl has started keeping count.', 10: 'Ten tries. This is going in the report.', 25: 'Twenty-five tries. The owl respects it, a little.', 50: 'Fifty tries. Go to bed.', 100: 'One hundred tries. The owl has told the moon.' };
  let deck = [];
  function knock() {
    if (mode === 'ready') return unwrap();
    if (mode !== 'wait') return;
    const left = env.at - now();
    tries.n++; tries.first ||= Date.now(); if (!env.preview) store.set('t-' + env.id, tries);
    if (!deck.length) deck = [...S.NO].sort(() => Math.random() - .5);
    const move = tries.n === 1 ? 'peek' : deck.pop(), l = LINES[move];
    S.refuse(move); move === 'stomp' ? setTimeout(thud, 330) : move === 'nod' || move === 'puffup' ? hoot(rndf(.92, 1.1)) : rustle(.22, .1);
    say(MILE[tries.n] || (left < 6e4 ? 'Less than a minute. Even the owl is watching the moon.' : l[tries.n > 8 ? 1 : 0]));
    navigator.vibrate?.(12);
  }
  $('#knock').onclick = knock;
  function digits(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), d = Math.floor(s / 86400), p = n => String(n).padStart(2, '0');
    return { d, t: `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` };
  }
  let shown = '';
  function paint(left) {
    const { d, t } = digits(left), key = d + t; if (key === shown) return; shown = key;
    $('#clock').innerHTML = (d ? `${d}<b>${d === 1 ? 'day' : 'days'}</b>` : '') + [...t].map(c => c === ':' ? '<i>:</i>' : `<span>${c}</span>`).join('');
    document.title = `${d ? d + 'd ' : ''}${t} until your letter`;
  }
  function wait(e) {
    const me = ++run; env = e; opened = ''; S.speed = 1; S.reset(); S.lights(0); S.seal(e.seal, e.from, false); S.mood(.55); deck = []; shown = '';
    tries = e.preview ? { n: 0, first: 0 } : store.get('t-' + e.id, { n: 0, first: 0 });
    $('#name').textContent = e.to; $('#by').textContent = `from ${e.from}`;
    $('#remind').hidden = !!e.preview; $('#unpreview').hidden = !e.preview;
    const real = e.preview ? made : e;
    $('#opens').textContent = e.preview ? 'A quick preview. The real one waits for the real midnight.' : sameClock(real.at, real.tz, HERE) ? `Opens at midnight, as ${dayName(real.at, HERE)} begins` : `Opens at midnight in ${city(real.tz)}, which is ${timeName(real.at, HERE)} on ${dayName(real.at, HERE)} for you`;
    clearInterval(ticking);
    if (!e.preview && e.at <= now()) { // they came after midnight: the show still waits for a tap
      if (store.get('o-' + e.id, false)) { S.reset(true); S.lights(12); S.setDark(1); S.clock(0); show('ready'); say('Your letter is open. Tap to read it again.'); return; }
      S.setDark(1); S.clock(0); show('wait'); say('Midnight has been and gone. Tap the owl for your letter.'); $('#clock').textContent = ''; $('#opens').textContent = `It has been ready since ${dayName(e.at, HERE)}, ${timeName(e.at, HERE)}`; $('#remind').hidden = true;
      $('#knock').onclick = () => { $('#knock').onclick = knock; midnight(me); }; return;
    }
    $('#knock').onclick = knock; show('wait'); say(tries.n ? `Back again. That was ${tries.n} ${tries.n === 1 ? 'try' : 'tries'} so far.` : 'You can try the envelope. The owl is awake enough.');
    const tick = () => {
      if (me !== run || mode !== 'wait') return clearInterval(ticking);
      const left = e.at - now(); paint(left); nightfall(e.preview ? 0 : left);
      // the moon shows the reader's side of the wait: both hands meet at the top when it opens
      const before = left / 6e4; S.clock(((720 - before) % 720 + 720) % 720, e.preview && before > .1 ? 0 : 200);
      if (left < 11000) S.mood(.05);
      if (left <= 0) { clearInterval(ticking); midnight(me); }
    };
    tick(); ticking = setInterval(tick, 200);
  }
  $('#remind').onclick = () => {
    const f = ms => new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''), x = s => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
    const fold = l => l.match(/.{1,70}/gsu).join('\r\n ');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Not before midnight//EN', 'BEGIN:VEVENT', `UID:${env.id}@not-before-midnight`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(env.at)}`, `DTEND:${f(env.at + 6e5)}`, `SUMMARY:${x(`Open the letter from ${env.from}`)}`, `DESCRIPTION:${x(location.href)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:The owl is ready', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].map(fold).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'letter-at-midnight.ics'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    say('Reminder saved. Open the file to add it to your calendar.');
  };

  /* ================= midnight ================= */
  const visible = () => document.hidden ? new Promise(r => document.addEventListener('visibilitychange', function f() { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } })) : Promise.resolve();
  async function unlock(e, alive) {
    if (e.preview) return e.text;
    for (let n = 0; alive(); n++) {
      try { return await Lock.open(e); } catch (x) {
        console.warn('not yet', x); if (n > 1) say(navigator.onLine ? 'The owl is waiting for the key. Trying again…' : 'You are offline. The owl will hand it over once you are connected.');
        await new Promise(r => setTimeout(r, Math.min(1200 + n * 600, 5000)));
      }
    }
  }
  let opened = '';
  async function midnight(me) {
    const alive = () => me === run, e = env; await visible(); if (!alive()) return;
    say(''); S.setDark(1); S.clock(0, 300); S.mood(0); show('show');
    const letter = unlock(e, alive), year = newYear((e.preview ? made : e).at, e.tz), name = e.to;
    document.fonts?.load('700 80px Kalam', name).catch(() => {});
    await S.sleep(900);
    for (let i = 1; i <= 12; i++) {
      if (!alive()) return;
      bell(); S.lights(i); S.to('halo', 1.14, 90).then(() => S.to('halo', 1, 480));
      if (i === 2) S.spell(year || name); if (i === 8 && year) S.spell(name);
      if (i > 2) S.rocket(year ? 1.15 : .9); if (year && i > 5) S.rocket();
      await S.sleep(year ? 760 : 620);
    }
    const text = await letter; if (!alive()) return; opened = text; say('');
    hoot(); await S.sleep(500); rustle(.7, .12, 900); await S.flyOff(); if (!alive()) return;
    S.speed = 1; if (!e.preview) store.set('o-' + e.id, true);
    show('ready'); say("It's midnight. Open your letter."); $('#knock').focus({ preventScroll: true });
    for (let n = 0; alive() && n < 40 && (mode === 'ready' || mode === 'letter'); n++) {
      if (!document.hidden) S.rocket(year ? 1 : .8);
      await S.sleep(mode === 'ready' ? 1500 : 3800);
    }
  }
  $('#skip').onclick = () => { S.speed = 12; };
  async function unwrap() {
    const me = run; $('#knock').hidden = true;
    if (!opened) { say('Unfolding…'); const t = await unlock(env, () => me === run); if (me !== run) return; opened = t; }
    say(''); rustle(.5, .16); await S.openEnvelope(); if (me !== run) return; read();
  }
  function read() {
    $('#lTo').textContent = env.to; $('#lText').textContent = opened; $('#lFrom').textContent = env.from;
    const n = tries.n, r = $('#report'); r.hidden = false;
    r.textContent = n ? `The owl's report: ${n === 1 ? 'one attempt' : n + ' attempts'} on the envelope before midnight${env.preview ? '.' : `, the first at ${timeName(tries.first, HERE)} on ${dayName(tries.first, HERE)}.`}` : "The owl's report: not one attempt on the envelope. Remarkable.";
    $('#reply').hidden = $('#print').hidden = !!env.preview; $('#done').hidden = !env.preview;
    if (!env.preview) S.spell(env.to); show('letter'); $('#letter').focus({ preventScroll: true });
  }
  $('#print').onclick = () => print();
  $('#reply').onclick = () => { draft = { ...draft, to: env.from, from: env.to, text: '', day: '1', tz: env.tz === HERE ? HERE : draft.tz }; save(); history.pushState(null, '', location.pathname + location.search); write(); };

  /* ================= start ================= */
  function start() {
    const h = location.hash.slice(1); opened = ''; clearInterval(ticking);
    if (h === 'hero' && mode) return;
    if (!h || h === 'hero') { if (mode !== 'write') write(); return; }
    try { wait(Lock.envelope(h)); } catch { write(); $('#err').textContent = 'That link was cut short. Ask for it again and copy the whole thing.'; }
  }
  addEventListener('hashchange', start); addEventListener('popstate', () => { if (!location.hash && mode !== 'write' && mode !== 'sealed') write(); });
  $('#brand').onclick = e => { e.preventDefault(); if (location.hash) history.pushState(null, '', location.pathname + location.search); if (mode !== 'write') write(); scrollTo({ top: 0 }); };
  start(); document.fonts?.ready.then(() => S.place(undefined, false));
  setInterval(() => { if (mode === 'write') refresh2(); }, 1000);
  function refresh2() { S.clock(clockFor(draft.tz), 300); }
  Lock.skew().then(d => { skew = d; }).catch(() => {});
})();
