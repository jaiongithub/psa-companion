// Module 3 · Keeping passwords safe: page wiring.
import { MEMBERS, escapeHtml, kvTable } from './cafe.js';
import { md5, sha256, toBase64, fromBase64, toHex, fromHex } from './hash.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const ALGOS = { md5: { fn: md5, name: 'MD5', bits: 128 }, sha256: { fn: sha256, name: 'SHA-256', bits: 256 } };
const shortHash = (h, n = 16) => `<code class="hh">${h.slice(0, n)}…</code>`;
const quoted = (s) => (s === '' ? '<span class="result-meta" style="margin:0">(empty text)</span>' : `“${escapeHtml(s).replace(/ $/, '<span class="sp" title="space">·</span>')}”`);
/** Show a hash, highlighting characters that differ from `ref` at the same position. */
function diffHash(h, ref) {
  if (!ref) return `<code class="hash">${h}</code>`;
  return `<code class="hash">${[...h].map((c, i) => (c === ref[i] ? `<span class="same">${c}</span>` : `<span class="chg">${c}</span>`)).join('')}</code>`;
}
const changed = (a, b) => [...a].filter((c, i) => c !== b[i]).length;
const randHex = (bytes) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, '0')).join('');

/* ------------------------------------------------------------------ *
 * 1 · Two ways to store a password
 * ------------------------------------------------------------------ */
(function storeScene() {
  const rows = (n, mode = '') => ({
    plain: kvTable(['username', 'password'], MEMBERS.slice(0, n).map((m) => ({ cells: [m.username, `<span class="${mode === 'expose' ? 'exposed' : ''}">${escapeHtml(m.password)}</span>`] }))),
    hash: kvTable(['username', 'password hash (SHA-256)'], MEMBERS.slice(0, n).map((m) => ({ cls: mode === 'login' && m.username === 'maya' ? 'hl-row' : '', cells: [m.username, shortHash(sha256(m.password))] }))),
  });
  const steps = [
    { n: 0, caption: 'Two café websites, two account tables. Both start empty.' },
    { n: 1, caption: 'Maya signs up with the password <b>latte-art-7</b>. The careless café writes it down as typed; the Bean Counter Café stores its <b>hash</b>.' },
    { n: 4, caption: 'Leo, Priya and Sam sign up too.' },
    { n: 4, mode: 'expose', caption: 'Now imagine someone glances at each table: a database admin, a backup copy, a log file. On the left they can read <b>every password</b>. On the right there are only fingerprints.' },
    { n: 4, mode: 'login', caption: 'The Bean Counter Café can still check Maya\'s login: it hashes what she types and compares fingerprints. Section 3 shows how.' },
  ];
  createScene({
    root: $('#st-plain'), captionEl: $('#st-caption'), controlsEl: $('#st-controls'), interval: 3800,
    steps: steps.map((s) => ({ caption: s.caption, onEnter: () => { const r = rows(s.n, s.mode); $('#st-plain').innerHTML = r.plain; $('#st-hash').innerHTML = r.hash; } })),
  });
})();

/* ------------------------------------------------------------------ *
 * 2a · Four facts about hashes
 * ------------------------------------------------------------------ */
(function factsScene() {
  const base = 'latte-art-7'; const ref = md5(base);
  const long = 'The Bean Counter Café opened in 2019 and serves fourteen kinds of coffee, eleven teas and a very good croissant.';
  const row = (input, out, tag = '', cls = '') => `<div class="hash-row ${cls}"><div class="hr-in">${input}</div><div class="hr-arrow">→ MD5 →</div><div class="hr-out">${out}</div>${tag ? `<div class="hr-tag">${tag}</div>` : ''}</div>`;
  const r1 = row(quoted(base), diffHash(ref));
  const steps = [
    { html: r1, caption: 'Hash <b>latte-art-7</b> with MD5 and you get 32 hex characters. (MD5 is used here because its hashes are shorter to read.)' },
    { html: r1 + row(quoted(base), diffHash(ref, ref), '✔ identical', 'ok'), caption: '<b>Same in, same out.</b> Hash the same text again, tomorrow or on another computer: exactly the same 32 characters.' },
    { html: r1 + row(quoted('latte-art-8'), diffHash(md5('latte-art-8'), ref), `${changed(md5('latte-art-8'), ref)} of 32 changed`, 'chg-row'), caption: '<b>Tiny change, totally different.</b> One digit changed in the input, and almost every character of the hash changed. Yellow marks the differences.' },
    { html: r1 + row(`“${long.slice(0, 38)}…” <small>(${long.length} characters)</small>`, diffHash(md5(long)), '32 characters') + row(quoted(''), diffHash(md5('')), '32 characters'), caption: '<b>Always the same length.</b> A whole paragraph, or no text at all: the hash is still exactly 32 characters.' },
    { html: `${r1}<div class="hash-row back"><div class="hr-in">?</div><div class="hr-arrow">← ✘ ←</div><div class="hr-out">${diffHash(ref)}</div><div class="hr-tag">no way back</div></div>`, caption: '<b>One way only.</b> Going from the hash back to <em>latte-art-7</em> isn\'t possible: the recipe throws information away as it mixes.' },
  ];
  createScene({ root: $('#hf-rows'), captionEl: $('#hf-caption'), controlsEl: $('#hf-controls'), interval: 3800, steps: steps.map((s) => ({ caption: s.caption, onEnter: () => { $('#hf-rows').innerHTML = s.html; } })) });
})();

/* ------------------------------------------------------------------ *
 * 2b · Hash machine
 * ------------------------------------------------------------------ */
(function hashMachine() {
  let algo = 'sha256'; let last = null; let lastAlgo = null;
  const input = $('#hm-input');
  const chips = ['latte-art-7', 'latte-art-8', 'Latte-art-7', 'latte-art-7 ', '', 'a', 'The Bean Counter Café serves fourteen kinds of coffee.'];
  $('#hm-chips').innerHTML = chips.map((c, i) => `<button type="button" class="chip" data-i="${i}" style="font-family:var(--mono);white-space:pre">${c === '' ? '(empty)' : escapeHtml(c.length > 18 ? `${c.slice(0, 16)}…` : c)}</button>`).join('');
  function run() {
    const A = ALGOS[algo]; const h = A.fn(input.value);
    const ref = last && lastAlgo === algo ? last : null;
    $('#hm-in').innerHTML = quoted(input.value);
    $('#hm-name').textContent = A.name;
    $('#hm-out').innerHTML = diffHash(h, ref);
    $('#hm-meta').textContent = `${A.name} · always ${A.bits / 4} hex characters (${A.bits} bits)${ref ? ` · ${changed(h, ref)} of ${h.length} characters differ from the previous hash${h === ref ? ' (identical: same input)' : ''}` : ''}`;
    last = h; lastAlgo = algo;
  }
  $('#hm-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { input.value = chips[b.dataset.i]; run(); } });
  input.addEventListener('input', run);
  $('#hm-algo').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    algo = b.dataset.a; $('#hm-algo').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 3a · The check step, opened up
 * ------------------------------------------------------------------ */
const MAYA_HASH = sha256('latte-art-7');
function flowHtml({ typed = null, hash = false, compare = false }) {
  const h = typed === null ? '' : sha256(typed);
  const match = h === MAYA_HASH;
  return `
    <div class="cf-box"><div class="sub-label">Typed at login</div><div class="cf-val">${typed === null ? '<span class="result-meta">waiting…</span>' : quoted(typed)}</div></div>
    <div class="cf-arrow">${hash ? '→ ⚙️ SHA-256 →' : '→'}</div>
    <div class="cf-box"><div class="sub-label">Login hash (made now)</div><div class="cf-val">${hash ? (compare ? diffHash(h, MAYA_HASH) : `<code class="hash">${h}</code>`) : '<span class="result-meta">not made yet</span>'}</div></div>
    <div class="cf-box stored"><div class="sub-label">Stored hash for maya</div><div class="cf-val"><code class="hash">${MAYA_HASH}</code></div></div>
    <div class="cf-verdict ${compare ? (match ? 'ok' : 'bad') : ''}">${compare ? (match ? '✔ The hashes match: password right' : `✘ The hashes differ (${changed(h, MAYA_HASH)} of 64 characters): password wrong`) : ''}</div>`;
}
(function checkScene() {
  const steps = [
    { s: {}, caption: 'The café stored this hash when Maya chose her password. That\'s all it keeps.' },
    { s: { typed: 'latte-art-7' }, caption: 'Maya logs in and types <b>latte-art-7</b>. It arrives at the server in the login request.' },
    { s: { typed: 'latte-art-7', hash: true }, caption: 'The server runs <b>the same hash function</b> on what she typed, making a fresh login hash.' },
    { s: { typed: 'latte-art-7', hash: true, compare: true }, caption: 'It compares the two hashes character by character. All 64 match, so the password was right.' },
    { s: { typed: 'latte-art-8', hash: true, compare: true }, caption: 'If someone types <b>latte-art-8</b>, the login hash comes out completely different, so the check fails.' },
    { s: { typed: 'latte-art-8', hash: true, compare: true }, caption: 'Notice what the server <b>never</b> needed: a stored copy of the real password.' },
  ];
  createScene({ root: $('#ck-flow'), captionEl: $('#ckf-caption'), controlsEl: $('#ckf-controls'), interval: 3800, steps: steps.map((x) => ({ caption: x.caption, onEnter: () => { $('#ck-flow').innerHTML = flowHtml(x.s); } })) });
})();

/* 3b · Try a password for Maya */
(function tryPassword() {
  const input = $('#tp-input');
  const run = () => { $('#tp-out').innerHTML = `<div class="check-flow">${flowHtml({ typed: input.value, hash: true, compare: true })}</div>`; };
  input.addEventListener('input', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 4 · Salt
 * ------------------------------------------------------------------ */
(function salt() {
  const people = [{ u: 'leo', p: 'sunny-day-1' }, { u: 'priya', p: 'sunny-day-1' }, { u: 'maya', p: 'latte-art-7' }];
  let salts = {};
  const newSalts = () => { salts = Object.fromEntries(people.map((x) => [x.u, randHex(8)])); };
  function run() {
    const on = $('#sl-on').checked;
    const rows = people.map((x) => ({ ...x, salt: on ? salts[x.u] : '', hash: sha256((on ? salts[x.u] : '') + x.p) }));
    const same = rows[0].hash === rows[1].hash;
    $('#sl-table').innerHTML = kvTable(['username', 'salt', 'stored hash'], rows.map((r, i) => ({
      cls: same && i < 2 ? 'twin' : '',
      cells: [r.username || r.u, on ? `<code>${r.salt}</code>` : '<span class="result-meta" style="margin:0">(none)</span>', shortHash(r.hash, 16)],
    })));
    $('#sl-math').innerHTML = rows.slice(0, 2).map((r) => `<div><b>${r.u}</b> · SHA-256( ${on ? `<code>${r.salt}</code> + ` : ''}<code>${r.p}</code> ) = ${shortHash(r.hash, 24)}</div>`).join('');
    $('#sl-note').textContent = same
      ? 'Leo and Priya have identical hashes. Anyone looking at the table can tell they share a password, without knowing what it is.'
      : 'Same password, different salts, so the stored hashes look nothing alike. At login the server reads the salt from the row, puts it in front of what was typed, and hashes that.';
  }
  newSalts();
  $('#sl-on').addEventListener('change', run);
  $('#sl-new').addEventListener('click', () => { newSalts(); $('#sl-on').checked = true; run(); });
  run();
})();

/* ------------------------------------------------------------------ *
 * 5a · Round trips
 * ------------------------------------------------------------------ */
(function tripScene() {
  const t = 'Hi Maya!';
  const trip = (label, out, back, ok, show) => `<div class="trip${show >= 2 ? (ok ? ' ok' : ' bad') : ''}"><div class="tp-label">${label}</div><div class="tp-cells"><span class="tp-text">${quoted(t)}</span><span class="tp-arrow">→</span><span class="tp-out"><code>${out}</code></span>${show >= 2 ? `<span class="tp-arrow">${ok ? '→' : '✘'}</span><span class="tp-text">${ok ? quoted(back) : '<span class="result-meta" style="margin:0">no way back</span>'}</span>` : ''}</div></div>`;
  const b64 = toBase64(t); const hx = toHex(t); const sh = `${sha256(t).slice(0, 24)}…`;
  const steps = [
    { rows: [['Base64', b64, t, true, 1]], caption: '<b>Encode</b> “Hi Maya!” as Base64. It looks scrambled: <code>SGkgTWF5YSE=</code>.' },
    { rows: [['Base64', b64, t, true, 2]], caption: 'Now <b>decode</b> it: back comes “Hi Maya!”, exactly. No password or key was needed; the recipe is public.' },
    { rows: [['Base64', b64, t, true, 2], ['Hex', hx, t, true, 2]], caption: '<b>Hex</b> is another encoding: two characters per byte. It decodes straight back too.' },
    { rows: [['Base64', b64, t, true, 2], ['Hex', hx, t, true, 2], ['SHA-256', sh, '', false, 1]], caption: 'Now <b>hash</b> the same text with SHA-256…' },
    { rows: [['Base64', b64, t, true, 2], ['Hex', hx, t, true, 2], ['SHA-256', sh, '', false, 2]], caption: '…and there\'s <b>no way back</b>. Encoding is an envelope anyone can open; a hash is a fingerprint.' },
  ];
  createScene({ root: $('#rt-rows'), captionEl: $('#rtp-caption'), controlsEl: $('#rtp-controls'), interval: 3600, steps: steps.map((s) => ({ caption: s.caption, onEnter: () => { $('#rt-rows').innerHTML = s.rows.map((r) => trip(...r)).join(''); } })) });
})();

/* ------------------------------------------------------------------ *
 * 5b · Encode, decode, hash
 * ------------------------------------------------------------------ */
(function bench() {
  const input = $('#eb-input');
  function run() {
    const v = input.value;
    const rows = [
      ['Base64 (encoding)', toBase64(v), fromBase64(toBase64(v)).text ?? '', true],
      ['Hex (encoding)', toHex(v), fromHex(toHex(v)).text ?? '', true],
      ['MD5 (hash)', md5(v), '', false],
      ['SHA-256 (hash)', sha256(v), '', false],
    ];
    $('#eb-out').innerHTML = kvTable(['turned into', 'result', 'back to text?'], rows.map(([k, out, back, ok]) => ({
      cells: [k, `<code class="wrap">${escapeHtml(out) || '<span class="result-meta">(empty)</span>'}</code>`, ok ? `<span class="good">✔ ${quoted(back)}</span>` : '<span class="bad">✘ impossible</span>'],
    })), 'wrap-table');
  }
  let kind = 'b64';
  const dIn = $('#dc-input');
  function decode() {
    const v = dIn.value.trim();
    if (!v) { $('#dc-out').innerHTML = ''; return; }
    const r = kind === 'b64' ? fromBase64(v) : fromHex(v);
    $('#dc-out').innerHTML = r.ok
      ? `<div class="live-sql">${quoted(r.text)}</div><p class="result-meta">Decoded instantly. No key was needed.</p>`
      : `<div class="error-box"><b>That didn't decode to readable text.</b><br>${kind === 'b64' ? 'Base64 uses A–Z, a–z, 0–9, + and /, with a length that\'s a multiple of 4. It may also be valid Base64 of something that isn\'t text.' : 'Hex needs an even number of characters, all 0–9 or a–f.'}</div>`;
  }
  input.addEventListener('input', run);
  dIn.addEventListener('input', decode);
  $('#dc-kind').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    kind = b.dataset.k; $('#dc-kind').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); decode();
  });
  run(); decode();
})();

/* ------------------------------------------------------------------ *
 * 6a · What is this string?
 * ------------------------------------------------------------------ */
(function mystery() {
  const choices = [['b64', 'Base64'], ['hex', 'Hex-encoded text'], ['h32', '32 hex characters (MD5-sized)'], ['h64', '64 hex characters (SHA-256-sized)']];
  const items = shuffle([
    { v: 'SGkgTWF5YSE=', a: 'b64', why: 'Capitals and small letters mixed, ends in =, length 12 (a multiple of 4). It decodes to “Hi Maya!”.' },
    { v: 'Q29mZmVlIHRpbWUg4piV', a: 'b64', why: 'No = this time, but mixed capitals, length 20 (a multiple of 4), and it decodes to “Coffee time ☕”. Padding only appears when it\'s needed.' },
    { v: toHex('Latte'), a: 'hex', why: 'Only 0–9 and a–f, and only 10 characters: too short for a hash. Each pair is one byte: 4c 61 74 74 65 = “Latte”.' },
    { v: md5('Bean Counter Café'), a: 'h32', why: 'Exactly 32 hex characters: the size of an MD5 hash. It doesn\'t decode to readable text.' },
    { v: sha256('Bean Counter Café'), a: 'h64', why: 'Exactly 64 hex characters: the size of a SHA-256 hash.' },
    { v: '9f2c7a1e5b3d80642c1e7a9b4d6f0a83', a: 'h32', why: '32 hex characters, so MD5-sized. This one is actually a random session ID: the look is identical, which is why context matters.' },
  ]);
  let i = 0; let score = 0; let tries = 0; let locked = false;
  $('#sp-choices').innerHTML = choices.map(([k, l]) => `<button type="button" data-k="${k}">${l}</button>`).join('');
  function show() {
    if (i >= items.length) { $('#sp-value').textContent = '🎉'; $('#sp-choices').style.display = 'none'; $('#sp-feedback').innerHTML = `Done: ${score} of ${items.length} right first time. <button type="button" class="chip" id="sp-again">Go again</button>`; return; }
    $('#sp-choices').style.display = '';
    $('#sp-value').textContent = items[i].v;
    $('#sp-value').classList.remove('pop'); void $('#sp-value').offsetWidth; $('#sp-value').classList.add('pop');
    $('#sp-score').textContent = `${i + 1} / ${items.length} · score ${score} · ${items[i].v.length} characters`;
    locked = false; tries = 0;
  }
  $('#sp-choices').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b || locked) return;
    const it = items[i]; tries++;
    if (b.dataset.k === it.a) { if (tries === 1) score++; locked = true; $('#sp-feedback').innerHTML = `<span class="good">✔ Right.</span> ${escapeHtml(it.why)} <button type="button" class="chip" id="sp-next">Next →</button>`; } else {
      $('#sp-feedback').innerHTML = `<span class="bad">✘ Not quite.</span> Count the characters (${it.v.length}) and check which ones appear: ${/^[0-9a-f]+$/.test(it.v) ? 'only 0–9 and a–f' : 'capitals and small letters mixed'}.`;
    }
  });
  $('#sp-feedback').addEventListener('click', (e) => {
    if (e.target.id === 'sp-next') { i++; $('#sp-feedback').textContent = ''; show(); }
    if (e.target.id === 'sp-again') { i = 0; score = 0; $('#sp-feedback').textContent = ''; show(); }
  });
  show();
})();

/* ------------------------------------------------------------------ *
 * 6b · String inspector
 * ------------------------------------------------------------------ */
(function inspector() {
  const input = $('#si-input');
  function run() {
    const v = input.value.trim();
    if (!v) { $('#si-out').innerHTML = '<p class="result-meta">Type or paste a string.</p>'; return; }
    const clues = [];
    const isHex = /^[0-9a-fA-F]+$/.test(v); const isB64chars = /^[A-Za-z0-9+/]+={0,2}$/.test(v);
    clues.push(['Length', `${v.length} characters`]);
    clues.push(['Characters used', isHex ? 'only 0–9 and a–f (hex)' : isB64chars ? 'letters, digits' + (/[+/]/.test(v) ? ', + or /' : '') + (/=$/.test(v) ? ', = at the end' : '') + ' (the Base64 alphabet)' : 'includes characters outside hex and Base64']);
    if (isHex) {
      if (v.length === 32) clues.push(['Hex size', '32 → the size of an MD5 hash (or any 128-bit value, such as a random ID)']);
      else if (v.length === 64) clues.push(['Hex size', '64 → the size of a SHA-256 hash']);
      const h = fromHex(v);
      clues.push(['As hex-encoded text', h.ok ? `decodes to ${quoted(h.text)}` : 'doesn\'t decode to readable text']);
    }
    if (isB64chars) {
      clues.push(['Multiple of 4?', v.length % 4 === 0 ? 'yes, as Base64 always is' : 'no, so it isn\'t complete Base64']);
      const b = fromBase64(v);
      clues.push(['As Base64', b.ok ? `decodes to ${quoted(b.text)}` : 'doesn\'t decode to readable text']);
    }
    $('#si-out').innerHTML = clues.map(([k, val]) => `<div class="clue"><span>${k}</span><b>${val}</b></div>`).join('');
  }
  input.addEventListener('input', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'The café stores only the SHA-256 hash of Maya\'s password. How does it check her login?',
    options: [
      { text: 'It hashes what she typed and compares the two hashes', correct: true, feedback: 'Same input, same hash. A match means she typed the right password.' },
      { text: 'It turns the stored hash back into the password', correct: false, feedback: 'Hashes are one-way: there\'s no turning them back. It doesn\'t need to.' },
      { text: 'It asks Maya to type her hash', correct: false, feedback: 'Maya only ever types her password. The server makes the hash.' },
      { text: 'It can\'t check logins any more', correct: false, feedback: 'It can: hashing the typed password gives the same fingerprint when it\'s right.' },
    ],
  },
  {
    prompt: 'Leo and Priya both choose <code>sunny-day-1</code>. The café salts its hashes. What do their stored hashes look like?',
    options: [
      { text: 'Completely different', correct: true, feedback: 'Each has their own random salt, so hash(salt + password) differs.' },
      { text: 'Identical', correct: false, feedback: 'That\'s what happens without salt. Salt makes every hash unique.' },
      { text: 'The same except for the last few characters', correct: false, feedback: 'Any change to the input changes the whole hash, not just a few characters.' },
      { text: 'They\'re refused: two people can\'t share a password', correct: false, feedback: 'Websites can\'t stop that, and with salt they don\'t need to: the hashes still differ.' },
    ],
  },
  {
    prompt: 'A cookie holds <code>SGkgTWF5YSE=</code>. What can you say about it?',
    options: [
      { text: 'It looks like Base64, so anyone can decode it', correct: true, feedback: 'Mixed letters, a multiple of 4 long, ending in =. It decodes to “Hi Maya!”. Encoding hides nothing.' },
      { text: 'It\'s a hash, so it can\'t be read', correct: false, feedback: 'Hashes are written in hex (0–9, a–f). Capitals and = point to Base64, which decodes freely.' },
      { text: 'It\'s encrypted with a secret key', correct: false, feedback: 'Base64 has no key at all. It\'s a public recipe.' },
      { text: 'It\'s random noise', correct: false, feedback: 'Try decoding it: it\'s readable text in Base64 form.' },
    ],
  },
  {
    prompt: 'How long is an MD5 hash written in hex?',
    options: [
      { text: '32 characters, whatever the input', correct: true, feedback: 'MD5 always gives 128 bits = 32 hex characters. SHA-256 gives 64.' },
      { text: 'As long as the password', correct: false, feedback: 'Hashes are a fixed length: a paragraph and a single letter give the same size.' },
      { text: '64 characters', correct: false, feedback: 'That\'s SHA-256. MD5 is 32.' },
      { text: 'It varies', correct: false, feedback: 'A hash function always produces the same length.' },
    ],
  },
  {
    prompt: 'You change one character of the input. What happens to its SHA-256 hash?',
    options: [
      { text: 'It changes almost completely', correct: true, feedback: 'Tiny change, totally different. You can\'t tell the inputs were similar.' },
      { text: 'One character of the hash changes', correct: false, feedback: 'Hashes mix every bit of the input through every bit of the output.' },
      { text: 'Nothing: small changes are ignored', correct: false, feedback: 'Every change counts. Even an added space gives a new hash.' },
      { text: 'The hash gets one character longer', correct: false, feedback: 'The length never changes: always 64 for SHA-256.' },
    ],
  },
], { pick: 2 });

initPageChrome();
