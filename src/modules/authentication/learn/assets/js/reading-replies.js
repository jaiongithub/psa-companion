// Module 4 · Reading a reply closely: page wiring.
import { escapeHtml, mark, byteLen, idMaker } from './cafe.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { initPageChrome, reduceMotion } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const newId = idMaker(404);

/* ---------- The café's page templates ---------- */
const LOGIN_TEMPLATE = `<html>
<head><title>Bean Counter Café · Log in</title></head>
<body>
  <h1>Member login</h1>
  <form method="post" action="/login">
    <input name="username"> <input name="password" type="password">
    <button>Log in</button>
  </form>
  <p class="message">{{message}}</p>
</body>
</html>`;
const fill = (tpl, message) => tpl.replace('{{message}}', message);
const ACCOUNT_PAGE = `<html>
<head><title>Bean Counter Café · My account</title></head>
<body>
  <h1>Hi Maya</h1>
  <p>Your loyalty card: 7 of 10 stamps.</p>
  <a href="/logout">Log out</a>
</body>
</html>`;
const MISSING_PAGE = `<html>
<head><title>Bean Counter Café · Not found</title></head>
<body>
  <h1>Sorry, there's no page here.</h1>
</body>
</html>`;

/** A reply as data: { status, headers: [[name, value]], body }. Content-Length is added automatically. */
function reply(status, headers, body = '') {
  const hs = [...headers];
  hs.push(['Content-Length', String(byteLen(body))]);
  return { status, headers: hs, body };
}
const date = (s) => `Thu, 03 Dec 2026 10:00:${String(s).padStart(2, '0')} GMT`;
const REPLIES = {
  ok: { label: 'Successful login (POST /login)', r: reply('302 Found', [['Date', date(1)], ['Location', '/my-account'], ['Set-Cookie', `session=${newId(16)}; HttpOnly`]]) },
  fail: { label: 'Failed login (POST /login)', r: reply('200 OK', [['Date', date(7)], ['Content-Type', 'text/html']], fill(LOGIN_TEMPLATE, 'Invalid username or password.')) },
  form: { label: 'Login page (GET /login)', r: reply('200 OK', [['Date', date(0)], ['Content-Type', 'text/html']], fill(LOGIN_TEMPLATE, '')) },
  account: { label: 'Account page (GET /my-account)', r: reply('200 OK', [['Date', date(2)], ['Content-Type', 'text/html']], ACCOUNT_PAGE) },
  missing: { label: 'Missing page (GET /menu2)', r: reply('404 Not Found', [['Date', date(9)], ['Content-Type', 'text/html']], MISSING_PAGE) },
};
const lines = (r) => [`HTTP/1.1 ${r.status}`, ...r.headers.map(([n, v]) => `${n}: ${v}`), '', ...(r.body ? r.body.split('\n') : [])];
const NOISE = ['Date', 'Set-Cookie'];

/* ------------------------------------------------------------------ *
 * 1 · Labelling a reply
 * ------------------------------------------------------------------ */
(function anatomy() {
  const r = REPLIES.account.r; const ls = lines(r);
  const part = (i) => (i === 0 ? 'status' : i <= r.headers.length ? 'header' : i === r.headers.length + 1 ? 'blank' : 'body');
  const render = (on, extra = '') => ls.map((l, i) => {
    const p = part(i); const isLen = l.startsWith('Content-Length');
    const lit = on.includes(p) || (on.includes('len') && isLen);
    return `<span class="aline ${p}${lit ? ' lit' : ''}${on.includes('len') && isLen ? ' len' : ''}">${l === '' ? '<span class="blank-mark">⏎ (blank line)</span>' : escapeHtml(l)}</span>`;
  }).join('\n') + extra;
  const size = byteLen(r.body);
  const steps = [
    { on: [], label: '', caption: 'The café\'s reply to <b>GET /my-account</b>, exactly as it travels. Let\'s label it.' },
    { on: ['status'], label: '① Status line: protocol version and status code', caption: 'The <b>status line</b> comes first: <code>200 OK</code>, the request worked.' },
    { on: ['header'], label: '② Headers: one fact per line, Name: value', caption: 'Then the <b>headers</b>: when the reply was made, what type of content it is, and how big its body is.' },
    { on: ['blank'], label: '③ A blank line: the headers end here', caption: 'An <b>empty line</b> separates the headers from the body. That\'s how the browser knows where one stops and the other starts.' },
    { on: ['body'], label: '④ Body: the page itself', caption: 'Everything after the blank line is the <b>body</b>: the HTML the browser draws as Maya\'s account page.' },
    { on: ['body', 'len'], label: `⑤ Content-Length: ${size} = bytes in the body`, caption: `<b>Content-Length</b> says the body is <b>${size} bytes</b>. Each plain letter, space and line break is one byte (a few characters, like the é in Café, take two). Add them all up and that's the number you get.` },
  ];
  createScene({
    root: $('#an-reply'), captionEl: $('#an-caption'), controlsEl: $('#an-controls'), interval: 3600,
    steps: steps.map((s) => ({ caption: s.caption, onEnter: () => { $('#an-reply').innerHTML = render(s.on); $('#an-label').textContent = s.label || 'Press Play or Next'; } })),
  });
})();

/* ------------------------------------------------------------------ *
 * 2 · Reply comparer
 * ------------------------------------------------------------------ */
function diffLines(a, b) {
  const n = a.length; const m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const raw = []; let i = 0; let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { raw.push({ t: 'same', l: a[i], r: b[j] }); i++; j++; } else if (j < m && (i >= n || L[i][j + 1] >= L[i + 1][j])) { raw.push({ t: 'add', r: b[j] }); j++; } else { raw.push({ t: 'del', l: a[i] }); i++; }
  }
  // Pair a run of removed lines with the run of added lines after it, so changed lines sit side by side.
  const out = [];
  for (let k = 0; k < raw.length;) {
    if (raw[k].t === 'same') { out.push(raw[k]); k++; continue; }
    const dels = []; const adds = [];
    while (k < raw.length && raw[k].t !== 'same') { if (raw[k].t === 'del') dels.push(raw[k].l); else adds.push(raw[k].r); k++; }
    for (let x = 0; x < Math.max(dels.length, adds.length); x++) {
      const l = dels[x]; const r = adds[x];
      const name = (s) => (s && /^[A-Za-z-]+: /.test(s) ? s.split(':')[0] : null);
      const noise = l !== undefined && r !== undefined && name(l) && name(l) === name(r) && NOISE.includes(name(l));
      out.push({ t: l === undefined ? 'add' : r === undefined ? 'del' : noise ? 'noise' : 'chg', l, r });
    }
  }
  return out;
}
(function comparer() {
  const L = $('#cp-left'); const R = $('#cp-right');
  const opts = Object.entries(REPLIES).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('');
  L.innerHTML = opts; R.innerHTML = opts; L.value = 'ok'; R.value = 'fail';
  const cell = (s, side, t) => (s === undefined ? '<div class="dcell empty"></div>' : `<div class="dcell ${t}">${s === '' ? '<span class="blank-mark">⏎</span>' : escapeHtml(s)}</div>`);
  function run() {
    const a = REPLIES[L.value].r; const b = REPLIES[R.value].r;
    const rows = diffLines(lines(a), lines(b));
    $('#cp-diff').innerHTML = `<div class="dhead">${escapeHtml(REPLIES[L.value].label)}</div><div class="dhead">${escapeHtml(REPLIES[R.value].label)}</div>`
      + rows.map((x) => cell(x.l, 'l', x.t) + cell(x.r, 'r', x.t)).join('');
    const sum = [];
    if (L.value === R.value) sum.push(['same', 'These are the same reply. Pick two different ones.']);
    sum.push(a.status === b.status ? ['same', `Status: both <code>${a.status}</code>`] : ['real', `Status: <code>${a.status}</code> vs <code>${b.status}</code>`]);
    const ha = Object.fromEntries(a.headers); const hb = Object.fromEntries(b.headers);
    for (const h of [...new Set([...Object.keys(ha), ...Object.keys(hb)])]) {
      if (h === 'Content-Length') continue;
      if (!(h in ha)) sum.push([NOISE.includes(h) ? 'noise' : 'real', `Header <code>${h}</code> only on the right`]);
      else if (!(h in hb)) sum.push([NOISE.includes(h) ? 'noise' : 'real', `Header <code>${h}</code> only on the left${h === 'Set-Cookie' ? ' (a new random session ID: its value differs every time)' : ''}`]);
      else if (ha[h] !== hb[h]) sum.push([NOISE.includes(h) ? 'noise' : 'real', `Header <code>${h}</code> differs${h === 'Date' ? ': noise, it changes every second' : ''}`]);
    }
    const bodyRows = rows.filter((x) => x.t !== 'same' && x.t !== 'noise' && !/^(HTTP\/|[A-Za-z-]+: )/.test(x.l || x.r || '') && !(x.l === '' || x.r === '')).length;
    if (a.body === b.body) sum.push(['same', 'Body: identical']);
    else if (!a.body || !b.body) sum.push(['real', `Body: only the ${a.body ? 'left' : 'right'} reply has one (a redirect needs no page)`]);
    else sum.push(['real', `Body: ${bodyRows} line${bodyRows === 1 ? ' differs' : 's differ'}`]);
    const sa = byteLen(a.body); const sb = byteLen(b.body);
    sum.push(sa === sb ? ['same', `Size: both ${sa} bytes`] : ['real', `Size: ${sa} vs ${sb} bytes (${sb > sa ? '+' : ''}${sb - sa})`]);
    $('#cp-sum').innerHTML = sum.map(([k, t]) => `<div class="ds ${k}"><b>${k === 'same' ? '=' : k === 'noise' ? '~ noise' : '≠'}</b><span>${t}</span></div>`).join('');
  }
  L.addEventListener('change', run); R.addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 3a · Stopwatch on one login
 * ------------------------------------------------------------------ */
const KIND = { net: 'Network', srv: 'Server work', db: 'Database', hash: 'Password hash' };
const LOGIN_STEPS = [['Trip to the server', 20, 'net'], ['Read the request', 1, 'srv'], ['Find the account', 4, 'db'], ['Check the password (slow hash)', 85, 'hash'], ['Start a session', 2, 'srv'], ['Build the reply', 6, 'srv'], ['Trip back', 20, 'net']];
const total = (st) => st.reduce((s, x) => s + x[1], 0);
function barHtml(steps, upto = steps.length, scale = total(steps)) {
  return steps.map(([n, ms, k], i) => `<span class="seg ${k}${i < upto ? ' on' : ''}" style="width:${(ms / scale) * 100}%" title="${escapeHtml(n)}: ${ms} ms">${ms >= 8 && i < upto ? `${ms}` : ''}</span>`).join('');
}
(function stopwatch() {
  let shown = 0; let raf = 0;
  function countTo(target) {
    cancelAnimationFrame(raf);
    const from = shown; const start = performance.now(); const dur = reduceMotion() ? 0 : 600;
    const tick = (now) => {
      const p = dur ? Math.min(1, (now - start) / dur) : 1;
      shown = Math.round(from + (target - from) * p);
      $('#sw-time').textContent = `${shown} ms`;
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }
  const T = total(LOGIN_STEPS);
  const caps = [
    'Maya presses <b>Log in</b>. The stopwatch starts.',
    'The request travels across the internet to the café: <b>20 ms</b>.',
    'The server reads the request: <b>1 ms</b>.',
    'It finds Maya\'s account in the database: <b>4 ms</b>.',
    'It hashes what she typed with a deliberately slow hash and compares: <b>85 ms</b>, by far the biggest slice.',
    'It starts her session: <b>2 ms</b>.',
    'It builds the redirect reply: <b>6 ms</b>.',
    `The reply travels back: <b>20 ms</b>. Total: <b>${T} ms</b>, a little over a tenth of a second.`,
  ];
  createScene({
    root: $('#sw-bar'), captionEl: $('#sw-caption'), controlsEl: $('#sw-controls'), interval: 2600,
    steps: caps.map((caption, i) => ({
      caption,
      onEnter: () => {
        $('#sw-bar').innerHTML = barHtml(LOGIN_STEPS, i);
        $('#sw-steps').innerHTML = LOGIN_STEPS.map(([n, ms, k], j) => `<li class="${j < i ? 'done' : ''}${j === i - 1 ? ' now' : ''}"><span class="kdot ${k}"></span>${escapeHtml(n)}<b>${ms} ms</b></li>`).join('');
        countTo(total(LOGIN_STEPS.slice(0, i)));
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 3b · How much work is each page?
 * ------------------------------------------------------------------ */
(function pageWork() {
  const pages = {
    home: { label: 'Home page', note: 'The server already has this page ready-made, so it just sends it.', steps: [['Trip to the server', 20, 'net'], ['Send the stored page', 2, 'srv'], ['Trip back', 20, 'net']] },
    search: { label: 'Menu search', note: 'A search has to look through the database for matching drinks.', steps: [['Trip to the server', 20, 'net'], ['Read the request', 1, 'srv'], ['Search the menu', 15, 'db'], ['Build the page', 8, 'srv'], ['Trip back', 20, 'net']] },
    account: { label: 'My account', note: 'The server looks up the session, loads Maya\'s stamps, then builds her page.', steps: [['Trip to the server', 20, 'net'], ['Look up the session', 2, 'srv'], ['Load the stamps', 6, 'db'], ['Build the page', 7, 'srv'], ['Trip back', 20, 'net']] },
    login: { label: 'Log in', note: 'Most of a login\'s time goes on the deliberately slow password hash.', steps: LOGIN_STEPS },
  };
  const max = Math.max(...Object.values(pages).map((p) => total(p.steps)));
  let sel = 'login';
  $('#pw-pages').innerHTML = Object.entries(pages).map(([k, p]) => `<button type="button" class="chip" data-p="${k}" aria-pressed="${k === sel}">${p.label}</button>`).join('');
  function run() {
    $('#pw-rows').innerHTML = Object.entries(pages).map(([k, p]) => `<div class="pw-row${k === sel ? ' sel' : ''}"><span class="pw-name">${p.label}</span><div class="tbar small" style="width:${(total(p.steps) / max) * 100}%">${barHtml(p.steps, p.steps.length, total(p.steps))}</div><b>${total(p.steps)} ms</b></div>`).join('')
      + `<div class="legend-row">${Object.entries(KIND).map(([k, l]) => `<span><span class="kdot ${k}"></span>${l}</span>`).join('')}</div>`;
    const p = pages[sel];
    $('#pw-note').innerHTML = `${escapeHtml(p.label)}: ${p.steps.map(([n, ms]) => `${escapeHtml(n)} ${ms}`).join(' + ')} = <b>${total(p.steps)} ms</b>. ${escapeHtml(p.note)}`;
  }
  $('#pw-pages').addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]'); if (!b) return;
    sel = b.dataset.p; $('#pw-pages').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 4 · Ten identical requests
 * ------------------------------------------------------------------ */
(function wobble() {
  const BASE = total(LOGIN_STEPS);
  const MAX_MS = 400; const X0 = 40; const X1 = 620; const Y0 = 135;
  const xOf = (ms) => X0 + (Math.min(ms, MAX_MS) / MAX_MS) * (X1 - X0);
  const gauss = () => { let u = 0; let v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  let samples = []; let fresh = 0;
  function sample(busy) {
    let ms = BASE + Math.abs(gauss()) * 7 + gauss() * 3;
    if (Math.random() < 0.1) ms += 20 + Math.random() * 50;
    if (busy) { ms += Math.random() * 70; if (Math.random() < 0.25) ms += 60 + Math.random() * 160; }
    return Math.max(BASE - 6, Math.round(ms));
  }
  const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2); };
  function draw() {
    const ticks = [];
    for (let t = 0; t <= MAX_MS; t += 50) ticks.push(`<line x1="${xOf(t)}" x2="${xOf(t)}" y1="${Y0 + 4}" y2="${Y0 + 9}" class="tick"/><text x="${xOf(t)}" y="${Y0 + 24}" class="tlab">${t}${t === MAX_MS ? '+' : ''}</text>`);
    const stacks = new Map();
    const dots = samples.map((ms, i) => {
      const bin = Math.round(xOf(ms) / 9); const h = stacks.get(bin) || 0; stacks.set(bin, h + 1);
      return `<circle cx="${bin * 9}" cy="${Y0 - 6 - h * 9}" r="4" class="dot${i >= samples.length - fresh ? ' new' : ''}${ms > MAX_MS ? ' off' : ''}"><title>${ms} ms</title></circle>`;
    }).join('');
    const med = samples.length ? median(samples) : null;
    $('#wb-plot').innerHTML = `<line x1="${X0}" x2="${X1}" y1="${Y0}" y2="${Y0}" class="axis"/>${ticks.join('')}<text x="${X0}" y="20" class="tlab" style="text-anchor:start">reply time (ms) →</text>${dots}${med !== null ? `<line x1="${xOf(med)}" x2="${xOf(med)}" y1="12" y2="${Y0}" class="medline"/><text x="${xOf(med) + 4}" y="20" class="medlab">median ${med} ms</text>` : ''}`;
    if (!samples.length) { $('#wb-stats').innerHTML = '<span class="result-meta">No requests sent yet.</span>'; return; }
    const lo = Math.min(...samples); const hi = Math.max(...samples);
    $('#wb-stats').innerHTML = [['Requests', samples.length], ['Fastest', `${lo} ms`], ['Median', `${med} ms`], ['Slowest', `${hi} ms`], ['Spread', `${hi - lo} ms`]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
  }
  $('#wb-send').addEventListener('click', () => { const busy = $('#wb-busy').checked; for (let i = 0; i < 10; i++) samples.push(sample(busy)); fresh = 10; draw(); });
  $('#wb-clear').addEventListener('click', () => { samples = []; fresh = 0; draw(); });
  draw();
})();

/* ------------------------------------------------------------------ *
 * 5 · Template filler
 * ------------------------------------------------------------------ */
(function templates() {
  const msgs = ['', 'Invalid username or password.', 'Your session has ended. Please log in again.', 'Welcome! Log in to see your stamps.'];
  const custom = $('#tf-custom');
  let current = msgs[1];
  $('#tf-msgs').innerHTML = msgs.map((m, i) => `<button type="button" class="chip" data-i="${i}">${m ? escapeHtml(m) : '(empty gap)'}</button>`).join('');
  $('#tf-template').innerHTML = escapeHtml(LOGIN_TEMPLATE).replace('{{message}}', '<span class="gap">{{message}}</span>');
  const emptySize = byteLen(fill(LOGIN_TEMPLATE, ''));
  function run() {
    const body = fill(LOGIN_TEMPLATE, current); const size = byteLen(body);
    const bodyHtml = escapeHtml(LOGIN_TEMPLATE).replace('{{message}}', current ? `<span class="gap filled">${escapeHtml(current)}</span>` : '<span class="gap empty"></span>');
    $('#tf-reply').innerHTML = `HTTP/1.1 <span class="m">200 OK</span>\n<span class="hn">Content-Type:</span> text/html\n<span class="hn">Content-Length:</span> ${mark(String(size))}\n\n<span class="bd">${bodyHtml}</span>`;
    const extra = size - emptySize; const multi = byteLen(current) !== [...current].length;
    $('#tf-size').innerHTML = `<div class="sb-track"><div class="sb-base" style="width:${(emptySize / (emptySize + 120)) * 100}%"></div><div class="sb-extra" style="width:${(extra / (emptySize + 120)) * 100}%"></div></div>
      <p class="result-meta">The page with an empty gap is ${emptySize} bytes. This message adds <b>${extra}</b> byte${extra === 1 ? '' : 's'}, so Content-Length is <b>${size}</b>.${multi ? ' Some characters in your message take more than one byte each (like é or emoji), so the byte count is bigger than the number of characters.' : ''}</p>`;
    $('#tf-msgs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(msgs[b.dataset.i] === current && custom.value === '')));
  }
  $('#tf-msgs').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { current = msgs[b.dataset.i]; custom.value = ''; run(); } });
  custom.addEventListener('input', () => { current = custom.value; run(); });
  run();
})();

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'A reply has <code>Content-Length: 412</code>. What does 412 measure?',
    options: [
      { text: 'The size of the body, in bytes', correct: true, feedback: 'It counts everything after the blank line. Headers aren\'t included.' },
      { text: 'How long the reply took, in milliseconds', correct: false, feedback: 'Time isn\'t a header. Content-Length is about size.' },
      { text: 'The number of lines in the page', correct: false, feedback: 'It counts bytes, not lines. One English letter is one byte.' },
      { text: 'The size of the whole reply including headers', correct: false, feedback: 'Only the body is counted.' },
    ],
  },
  {
    prompt: 'Two replies are identical except for their <code>Date</code> header. What does that tell you?',
    options: [
      { text: 'Nothing much: Date changes every second anyway', correct: true, feedback: 'Date is noise. It differs between any two replies sent at different moments.' },
      { text: 'The two requests had different results', correct: false, feedback: 'Same status, same body, same size: the results were the same. Only the clock moved.' },
      { text: 'One of the replies is broken', correct: false, feedback: 'Every reply carries its own timestamp. Different dates are normal.' },
      { text: 'The server was restarted in between', correct: false, feedback: 'Date is just the current time. It says nothing about restarts.' },
    ],
  },
  {
    prompt: 'You send the same request three times and get 141 ms, 139 ms and 212 ms. What\'s the best explanation?',
    options: [
      { text: 'Normal noise: the network or server was briefly busier on the third', correct: true, feedback: 'Identical requests wobble. That\'s why one measurement means little and many show a pattern.' },
      { text: 'The third request did completely different work', correct: false, feedback: 'The requests were identical, so the work was too. The extra time came from outside the request.' },
      { text: 'The stopwatch is broken', correct: false, feedback: 'Variation is normal. Network and server load add random delays.' },
      { text: 'The page got bigger', correct: false, feedback: 'Same request, same page. The delay is noise.' },
    ],
  },
  {
    prompt: 'To describe how long a page usually takes, which is the most reliable?',
    options: [
      { text: 'The median of many measurements', correct: true, feedback: 'The middle value of many samples. A few slow stragglers barely move it.' },
      { text: 'A single measurement', correct: false, feedback: 'One sample might hit a busy moment. Measure many times.' },
      { text: 'The slowest measurement', correct: false, feedback: 'The slowest shows the worst moment, not the usual one.' },
      { text: 'The fastest measurement', correct: false, feedback: 'The fastest is the luckiest moment. The median shows what\'s typical.' },
    ],
  },
  {
    prompt: 'The login page template has a <code>{{message}}</code> gap. A longer message is put in. What happens to <code>Content-Length</code>?',
    options: [
      { text: 'It goes up, by the extra bytes in the message', correct: true, feedback: 'The message is part of the body, so a longer message means a bigger body.' },
      { text: 'It stays the same: the template didn\'t change', correct: false, feedback: 'Content-Length measures the filled-in page, not the template.' },
      { text: 'It goes down', correct: false, feedback: 'More text means more bytes, not fewer.' },
      { text: 'It doubles', correct: false, feedback: 'It grows by exactly the added bytes, not by a fixed factor.' },
    ],
  },
], { pick: 2 });

initPageChrome();
