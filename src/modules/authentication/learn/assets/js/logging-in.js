// Module 1 · Logging in, end to end: page wiring.
import { MEMBERS, findMember, escapeHtml, mark, byteLen, httpHtml, reqLine, resLine, idMaker, formEncode, msg, kvTable } from './cafe.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const FAIL_MSG = 'Invalid username or password.';

function accountsTable(hit = null, miss = false) {
  return kvTable(['username', 'email', 'stamps', 'role'], MEMBERS.map((m) => ({
    cls: hit === m.username ? 'hl-row' : miss ? 'dim' : '',
    cells: [escapeHtml(m.username), escapeHtml(m.email), m.stamps, m.role],
  })));
}

/* ------------------------------------------------------------------ *
 * 1 · Two doors animation
 * ------------------------------------------------------------------ */
(function doorsScene() {
  const P = { maya: '👩 Maya', sam: '🧑‍🍳 Sam', guest: '👤 Visitor' };
  const badge = { maya: 'member', sam: 'staff' };
  const steps = [
    { pos: { maya: 'out', sam: 'out', guest: 'out' }, front: ['', ''], staff: ['', ''], caption: 'The café has two doors. The <b>front door</b> lets members in; the <b>staff door</b> leads to the back room where prices are changed.' },
    { pos: { maya: 'front', sam: 'out', guest: 'out' }, front: ['busy', 'Checking Maya\'s password…'], staff: ['', ''], caption: 'Maya gives her username and password at the front door. The question here is <b>who are you?</b>' },
    { pos: { maya: 'hall', sam: 'out', guest: 'out' }, front: ['ok', '✔ You\'re Maya'], staff: ['', ''], logged: ['maya'], caption: 'The password matches, so Maya is <b>authenticated</b>. She\'s inside, wearing a “member” badge.' },
    { pos: { maya: 'staffdoor', sam: 'out', guest: 'out' }, front: ['', ''], staff: ['bad', '✘ 403 · members can\'t enter'], logged: ['maya'], caption: 'Maya tries the staff door. Nobody doubts who she is, but members aren\'t <b>authorised</b> to enter. The answer is <b>403 Forbidden</b>.' },
    { pos: { maya: 'hall', sam: 'hall', guest: 'out' }, front: ['ok', '✔ You\'re Sam'], staff: ['', ''], logged: ['maya', 'sam'], caption: 'Sam logs in at the front door with his own password. His account has the <b>staff</b> role.' },
    { pos: { maya: 'hall', sam: 'staff', guest: 'out' }, front: ['', ''], staff: ['ok', '✔ Staff may enter'], logged: ['maya', 'sam'], caption: 'Same staff door, different answer: Sam\'s role allows it. Authorisation looks at <b>what you may do</b>.' },
    { pos: { maya: 'hall', sam: 'staff', guest: 'staffdoor' }, front: ['', ''], staff: ['bad', '✘ 401 · log in first'], logged: ['maya', 'sam'], caption: 'A visitor who never logged in walks up to the staff door. The website doesn\'t know who they are at all: <b>401</b>, “log in first”.' },
  ];
  const chip = (who, logged) => `<span class="person${logged.includes(who) ? ' in' : ''}">${P[who]}${logged.includes(who) ? `<small>${badge[who]}</small>` : ''}</span>`;
  function render(s) {
    const logged = s.logged || [];
    const at = (place) => Object.keys(P).filter((k) => s.pos[k] === place).map((k) => chip(k, logged)).join('');
    const door = (cls, icon, label, q, st, place) => `<div class="door ${cls} ${st[0]}"><div class="door-top">${icon} ${label}</div><small>${q}</small><div class="door-who">${at(place)}</div><div class="verdict">${st[1]}</div></div>`;
    $('#wh-map').innerHTML = `
      <div class="zone"><h4>Outside</h4><div class="people">${at('out')}</div></div>
      ${door('front', '🚪', 'Front door', 'Who are you?', s.front, 'front')}
      <div class="zone hall"><h4>☕ Café · members</h4><div class="people">${at('hall')}</div></div>
      ${door('staffd', '🔒', 'Staff door', 'Are you allowed?', s.staff, 'staffdoor')}
      <div class="zone back"><h4>Staff room</h4><div class="people">${at('staff')}</div></div>`;
  }
  createScene({
    root: $('#wh-map'), captionEl: $('#wh-caption'), controlsEl: $('#wh-controls'), interval: 3600,
    steps: steps.map((s) => ({ caption: s.caption, onEnter: () => render(s) })),
  });
})();

/* ------------------------------------------------------------------ *
 * 2 · Proof sorter
 * ------------------------------------------------------------------ */
(function proofSorter() {
  const cards = [
    { e: '🔑', n: 'Password', k: 'know', why: 'You carry it in your head. Anyone who learns it can use it, which is why it\'s often paired with another kind.' },
    { e: '🔢', n: 'PIN', k: 'know', why: 'A short number you remember: something you know.' },
    { e: '🐶', n: 'Name of your first pet', k: 'know', why: 'A memorable answer is knowledge, even though it\'s about a pet.' },
    { e: '📱', n: 'Phone that receives a text code', k: 'have', why: 'The code proves you hold that phone right now. The code itself is just the evidence.' },
    { e: '⏱', n: 'Authenticator app codes', k: 'have', why: 'The codes are made by the app on your phone. Without the phone, no code.' },
    { e: '🗝', n: 'USB security key', k: 'have', why: 'A physical object you plug in or tap. You have to hold it.' },
    { e: '💳', n: 'Bank card', k: 'have', why: 'A card is something you carry. (Its PIN is the “know” part.)' },
    { e: '👆', n: 'Fingerprint', k: 'are', why: 'Part of your body: something you are. These are called biometrics.' },
    { e: '🙂', n: 'Face scan', k: 'are', why: 'Your face is something you are.' },
    { e: '🗣', n: 'Voice match', k: 'are', why: 'Your voice is part of you, so it counts as something you are.' },
  ];
  const label = { know: 'Know', have: 'Have', are: 'Are' };
  const state = new Map(); // index → { done, tries }
  const order = shuffle(cards.map((_, i) => i));
  function render() {
    $('#pf-cards').innerHTML = order.map((i) => {
      const c = cards[i]; const st = state.get(i) || {};
      return `<div class="proof-card${st.done ? ' done' : ''}" data-i="${i}">
        <div class="pc-name"><span aria-hidden="true">${c.e}</span> ${c.n}</div>
        ${st.done ? `<div class="pc-kind">${label[c.k]}</div>` : `<div class="pc-btns">${['know', 'have', 'are'].map((k) => `<button type="button" class="chip" data-k="${k}">${label[k]}</button>`).join('')}</div>`}
      </div>`;
    }).join('');
    const done = [...state.values()].filter((s) => s.done).length;
    const first = [...state.values()].filter((s) => s.done && s.tries === 1).length;
    $('#pf-score').textContent = `${done} / ${cards.length} sorted · ${first} first try`;
    if (done === cards.length) $('#pf-feedback').innerHTML = '<span class="good">All sorted!</span> Notice how many “have” proofs live on a phone. That\'s why phones are the usual second factor.';
  }
  $('#pf-cards').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    const i = +b.closest('[data-i]').dataset.i; const c = cards[i];
    const st = state.get(i) || { tries: 0 }; st.tries++;
    if (b.dataset.k === c.k) { st.done = true; $('#pf-feedback').innerHTML = `<span class="good">✔ ${c.n}: something you ${c.k}.</span> ${c.why}`; } else {
      $('#pf-feedback').innerHTML = `<span class="bad">✘ Not “${label[b.dataset.k]}”.</span> ${b.dataset.k === 'know' ? 'Could you forget it? ' : b.dataset.k === 'have' ? 'Could you lose it or leave it at home? ' : 'Is it part of your body? '}Try another kind for <b>${c.n}</b>.`;
    }
    state.set(i, st); render();
  });
  render();
})();

/* ------------------------------------------------------------------ *
 * 3a · Status code sorter
 * ------------------------------------------------------------------ */
(function statusSorter() {
  const fams = [['2', '2xx · It worked'], ['3', '3xx · Look elsewhere'], ['4', '4xx · Problem with the request'], ['5', '5xx · The server broke']];
  const codes = shuffle([
    ['200 OK', 'Everything worked; here\'s the page. The café sends this with your account page.'],
    ['302 Found', 'A redirect: “go to the address in Location”. The café sends it straight after a successful login.'],
    ['301 Moved Permanently', 'A redirect the browser remembers, used when a page has moved for good.'],
    ['400 Bad Request', 'The request itself didn\'t make sense, for example broken JSON.'],
    ['401 Unauthorized', 'Despite its name, this means “we don\'t know who you are”: log in first.'],
    ['403 Forbidden', 'We know who you are, and you\'re not allowed. Maya at the staff door.'],
    ['404 Not Found', 'There\'s nothing at that address.'],
    ['429 Too Many Requests', 'Slow down: too many requests in a short time. Module 5 covers limits like this.'],
    ['500 Internal Server Error', 'Something went wrong inside the website. Not your fault.'],
    ['503 Service Unavailable', 'The website is down or overloaded for now.'],
  ]);
  let i = 0; let score = 0; let tries = 0; let locked = false;
  $('#sc-choices').innerHTML = fams.map(([d, l]) => `<button type="button" data-d="${d}">${l}</button>`).join('');
  function show() {
    if (i >= codes.length) {
      $('#sc-code').textContent = '🎉';
      $('#sc-feedback').innerHTML = `Done: ${score} of ${codes.length} right first time. <button type="button" class="chip" id="sc-again">Go again</button>`;
      $('#sc-choices').style.display = 'none';
      return;
    }
    $('#sc-choices').style.display = '';
    $('#sc-code').textContent = codes[i][0];
    $('#sc-code').classList.remove('pop'); void $('#sc-code').offsetWidth; $('#sc-code').classList.add('pop');
    $('#sc-score').textContent = `${i + 1} / ${codes.length} · score ${score}`;
    locked = false; tries = 0;
  }
  $('#sc-choices').addEventListener('click', (e) => {
    const b = e.target.closest('[data-d]'); if (!b || locked) return;
    const [code, meaning] = codes[i]; tries++;
    if (code[0] === b.dataset.d) {
      if (tries === 1) score++;
      locked = true;
      $('#sc-feedback').innerHTML = `<span class="good">✔ ${code}</span> · ${meaning} <button type="button" class="chip" id="sc-next">Next code →</button>`;
    } else {
      $('#sc-feedback').innerHTML = `<span class="bad">✘ Not ${b.dataset.d}xx.</span> Look at the first digit: ${code[0]}.`;
    }
  });
  $('#sc-feedback').addEventListener('click', (e) => {
    if (e.target.id === 'sc-next') { i++; $('#sc-feedback').textContent = ''; show(); }
    if (e.target.id === 'sc-again') { i = 0; score = 0; $('#sc-feedback').textContent = ''; show(); }
  });
  show();
})();

/* ------------------------------------------------------------------ *
 * 3b · Redirect animation
 * ------------------------------------------------------------------ */
function cafePage(kind, opts = {}) {
  if (kind === 'login') {
    return `<div class="cafe-page"><h5>☕ Bean Counter Café · Member login</h5>
      <div class="fake-field">Username <span>${escapeHtml(opts.u || '')}</span></div>
      <div class="fake-field">Password <span>${'•'.repeat((opts.p || '').length)}</span></div>
      <span class="cafe-btn${opts.pressed ? ' pressed' : ''}">Log in</span>
      ${opts.msg ? `<p class="cafe-msg">${escapeHtml(opts.msg)}</p>` : ''}</div>`;
  }
  if (kind === 'account') {
    const m = findMember(opts.user);
    return `<div class="cafe-page"><h5>Hi ${escapeHtml(m.name)} ☕</h5><p style="margin:.2rem 0 .4rem;font-size:.85rem">Your loyalty card: ${m.stamps} of 10 stamps</p>
      <div class="stamps">${Array.from({ length: 10 }, (_, k) => `<span class="${k < m.stamps ? 'on' : ''}">☕</span>`).join('')}</div></div>`;
  }
  return '<div class="cafe-page"><p style="color:#64748b">Loading…</p></div>';
}
(function redirectScene() {
  const sid = 'k3v9q2m7x1c8';
  const body = 'username=maya&password=latte-art-7';
  const r1 = msg('req', httpHtml({ first: reqLine('POST', '/login'), headers: [['Host', 'cafe.example'], ['Content-Type', 'application/x-www-form-urlencoded'], ['Content-Length', String(byteLen(body))]], body: escapeHtml(body) }));
  const s1 = msg('res', httpHtml({ first: `HTTP/1.1 ${mark('302 Found')}`, headers: [['Location', mark('/my-account')], ['Set-Cookie', `session=${sid}`]] }));
  const r2 = msg('req', httpHtml({ first: reqLine('GET', '/my-account'), headers: [['Host', 'cafe.example'], ['Cookie', `session=${sid}`]] }), 'sent automatically');
  const s2 = msg('res', httpHtml({ first: resLine('200 OK'), headers: [['Content-Type', 'text/html']], body: '&lt;h1&gt;Hi Maya ☕&lt;/h1&gt; …' }));
  const steps = [
    { url: 'cafe.example/login', page: cafePage('login', { u: 'maya', p: 'latte-art-7' }), convo: '', caption: 'Maya has filled in the café\'s login form.' },
    { url: 'cafe.example/login', page: cafePage('login', { u: 'maya', p: 'latte-art-7', pressed: true }), convo: r1, caption: 'She presses <b>Log in</b>. The browser sends a <b>POST</b> request with her username and password in the body.' },
    { url: 'cafe.example/login', page: cafePage('login', { u: 'maya', p: 'latte-art-7', pressed: true }), convo: r1 + s1, caption: 'The login worked, but the reply has no page in it. It\'s <b>302 Found</b>: “go to <b>/my-account</b>”. It also sets a session cookie (Module 2).' },
    { url: 'cafe.example/my-account', page: cafePage('loading'), convo: s1 + r2, caption: 'The browser follows the <b>Location</b> header by itself, with a second request: <b>GET /my-account</b>. Maya never clicked anything.' },
    { url: 'cafe.example/my-account', page: cafePage('account', { user: 'maya' }), convo: r2 + s2, caption: 'The second reply is <b>200 OK</b> with the account page. One click, two requests, two replies.' },
  ];
  createScene({
    root: $('#rd-convo'), captionEl: $('#rd-caption'), controlsEl: $('#rd-controls'), interval: 3800,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => { $('#rd-url').textContent = s.url; $('#rd-page').innerHTML = s.page; $('#rd-convo').innerHTML = s.convo || '<p class="result-meta">No messages yet.</p>'; },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 4a · Form or JSON?
 * ------------------------------------------------------------------ */
(function formOrJson() {
  let fmt = 'form';
  function run() {
    const u = $('#js-user').value; const p = $('#js-pass').value;
    let ct; let body; let read;
    if (fmt === 'form') {
      ct = 'application/x-www-form-urlencoded'; body = `username=${formEncode(u)}&password=${formEncode(p)}`;
      read = [['username', u, 'text'], ['password', p, 'text']];
    } else {
      ct = 'application/json'; body = `{"username": ${JSON.stringify(u)}, "password": ${JSON.stringify(p)}}`;
      read = Object.entries(JSON.parse(body)).map(([k, v]) => [k, v, 'text (string)']);
    }
    $('#js-req').innerHTML = httpHtml({ first: reqLine('POST', '/login'), headers: [['Host', 'cafe.example'], ['Content-Type', mark(ct)], ['Content-Length', String(byteLen(body))]], body: mark(body) });
    $('#js-read').innerHTML = kvTable(['name', 'value', 'type'], read.map(([k, v, t]) => ({ cells: [k, escapeHtml(v), t] })))
      + `<p class="result-meta">${fmt === 'form' ? 'Form values are always text. The server reads name=value pairs.' : 'The JSON says each value is text by putting it in double quotes. The server reads the same two values.'}</p>`;
  }
  $('#js-fmt').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    fmt = b.dataset.f; $('#js-fmt').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
  });
  $('#js-user').addEventListener('input', run); $('#js-pass').addEventListener('input', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 4b · JSON value types
 * ------------------------------------------------------------------ */
(function jsonTypes() {
  const card = { username: 'maya', stamps: 7, member: true, nickname: null, favourites: ['flat white', 'croissant'], card: { level: 'gold', since: 2024 } };
  const kind = (v) => (v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v === 'object' ? 'object' : typeof v === 'string' ? 'text' : typeof v === 'number' ? 'number' : 'boolean');
  const about = {
    text: 'Text (a “string”) is always written in double quotes. Anything inside the quotes is text, even digits: "7" is text, 7 is a number.',
    number: 'A number is written bare, without quotes. It can be whole (7) or have a decimal point (4.5).',
    boolean: 'true and false are written bare, in small letters. They answer yes/no questions.',
    null: 'null means “no value here”. It\'s different from "" (empty text) and from 0.',
    list: 'A list (an “array”) holds several values in order, inside [ ], separated by commas. The items can be any type, and the list can have any length, even zero: [].',
    object: 'An object holds named values inside { }. Each entry is "name": value. The whole JSON body is itself one big object.',
  };
  const paths = new Map(); let n = 0;
  function render(v, path, ind) {
    const id = n++; paths.set(String(id), { v, path });
    const k = kind(v); const pad = '  '.repeat(ind);
    if (k === 'list') return `<span class="jv jv-list" data-id="${id}">[${v.map((x, i) => render(x, `${path}[${i}]`, ind + 1)).join(', ')}]</span>`;
    if (k === 'object') {
      const inner = Object.entries(v).map(([key, x]) => `\n${pad}  <span class="jk">"${key}"</span>: ${render(x, path ? `${path}.${key}` : key, ind + 1)}`).join(',');
      return `<span class="jv jv-obj" data-id="${id}">{${inner}\n${pad}}</span>`;
    }
    const text = k === 'text' ? `"${escapeHtml(v)}"` : String(v);
    return `<span class="jv jv-${k}" data-id="${id}">${text}</span>`;
  }
  $('#jt-view').innerHTML = `<pre>${render(card, '', 0)}</pre>`;
  const explain = $('#jt-explain');
  explain.innerHTML = '<span style="color:var(--muted)">Click any value on the left: a piece of text, a number, the list in [ ], or one of the { } brackets.</span>';
  $('#jt-view').addEventListener('click', (e) => {
    const el = e.target.closest('.jv'); if (!el) return;
    $('#jt-view').querySelectorAll('.jv.sel').forEach((x) => x.classList.remove('sel'));
    el.classList.add('sel');
    const { v, path } = paths.get(el.dataset.id); const k = kind(v);
    let extra = '';
    if (k === 'list') extra = ` This one has <b>${v.length}</b> items, both text. Items are counted from 0, so <code>favourites[0]</code> is "${escapeHtml(v[0])}".`;
    if (k === 'object') extra = path ? ` This one is nested inside the main object, with ${Object.keys(v).length} named values.` : ` This is the whole member card, with ${Object.keys(v).length} named values.`;
    explain.innerHTML = `<span class="tag tag-col">${k === 'boolean' ? 'true / false' : k}</span> <code>${escapeHtml(path || '(the whole thing)')}</code><p style="margin:.5rem 0 0">${about[k]}${extra}</p>`;
  });
})();

/* ------------------------------------------------------------------ *
 * Shared: the café's login logic (used by the animation and the bench)
 * ------------------------------------------------------------------ */
function loginSteps(u, p) {
  const m = findMember(u);
  const steps = [{ ok: true, t: `Read the values: username = “${u}”, password = (${p.length} character${p.length === 1 ? '' : 's'})` }];
  if (!m) {
    steps.push({ ok: false, t: `Find the account: no account called “${u}”` });
    steps.push({ ok: false, t: 'Decide: refuse' });
    return { ok: false, steps, fail: 'find' };
  }
  steps.push({ ok: true, t: `Find the account: found ${m.name}` });
  if (m.password !== p) {
    steps.push({ ok: false, t: 'Check the password: doesn\'t match' });
    steps.push({ ok: false, t: 'Decide: refuse' });
    return { ok: false, steps, fail: 'check', m };
  }
  steps.push({ ok: true, t: 'Check the password: matches' });
  steps.push({ ok: true, t: `Decide: let ${m.name} in, start a session` });
  return { ok: true, steps, m };
}

/* ------------------------------------------------------------------ *
 * 5 · Pipeline animation
 * ------------------------------------------------------------------ */
(function pipelineScene() {
  const stages = ['Read', 'Find account', 'Check password', 'Decide', 'Reply'];
  const failReply = `<pre class="http">${httpHtml({ first: resLine('200 OK'), headers: [['Content-Type', 'text/html']], body: `… &lt;p class="error"&gt;${mark(FAIL_MSG)}&lt;/p&gt; …` })}</pre>`;
  const okReply = `<pre class="http">${httpHtml({ first: `HTTP/1.1 ${mark('302 Found')}`, headers: [['Location', '/my-account'], ['Set-Cookie', 'session=k3v9q2m7x1c8']] })}</pre>`;
  const reqBox = (u, p) => `<pre class="http">${httpHtml({ first: reqLine('POST', '/login'), headers: [['Host', 'cafe.example']], body: escapeHtml(`username=${u}&password=${p}`) })}</pre>`;
  const steps = [
    { who: ['maya', 'latte-art-7'], st: [], d: reqBox('maya', 'latte-art-7'), caption: 'A login request arrives: username <b>maya</b>, password <b>latte-art-7</b>.' },
    { who: ['maya', 'latte-art-7'], st: ['a'], d: kvTable(['value', 'read as'], [{ cells: ['username', 'maya'] }, { cells: ['password', 'latte-art-7'] }]), caption: '<b>Read:</b> the server pulls the two values out of the request body.' },
    { who: ['maya', 'latte-art-7'], st: ['d', 'a'], d: accountsTable('maya'), caption: '<b>Find the account:</b> it looks for the username among its accounts, and finds Maya.' },
    { who: ['maya', 'latte-art-7'], st: ['d', 'd', 'a'], d: '<div class="compare"><span>typed: <b>latte-art-7</b></span><span class="vs">=</span><span>stored for maya: <b>latte-art-7</b></span><span class="good">✔ match</span></div>', caption: '<b>Check the password:</b> it compares what was typed with what it stored for Maya. They match. (Module 3 shows how the stored password is kept safe.)' },
    { who: ['maya', 'latte-art-7'], st: ['d', 'd', 'd', 'a'], d: kvTable(['session', 'belongs to', 'started'], [{ cls: 'hl-row', cells: ['k3v9q2m7x1c8', 'maya', 'just now'] }]), caption: '<b>Decide:</b> everything checks out, so the server starts a <b>session</b> for Maya: its memory that she\'s logged in.' },
    { who: ['maya', 'latte-art-7'], st: ['d', 'd', 'd', 'd', 'a'], d: okReply, caption: '<b>Reply:</b> a 302 redirect to her account page, plus the session cookie. Login complete.' },
    { who: ['maya', 'latte-art-8'], st: ['d', 'd', 'f', 'f', 'd'], d: `<div class="compare"><span>typed: <b>latte-art-8</b></span><span class="vs">≠</span><span>stored for maya: <b>latte-art-7</b></span><span class="bad">✘ no match</span></div>${failReply}`, caption: 'Another try with a <b>wrong password</b>. The account is found, but the check fails. The server shows the login page again with a message.' },
    { who: ['zara', 'anything1'], st: ['d', 'f', 's', 'f', 'd'], d: `${accountsTable(null, true)}${failReply}`, caption: 'Now a username the café doesn\'t have: <b>zara</b>. The search finds nothing, so there\'s no password to check at all.' },
    { who: ['', ''], st: ['d', 'd', 'd', 'd', 'd'], d: `<div class="two-tables"><div><div class="sub-label">Wrong password</div>${failReply}</div><div><div class="sub-label">Unknown username</div>${failReply}</div></div>`, caption: 'The two failures stopped at different steps, but the café sends <b>the same reply</b> for both, by design. Module 4 looks at replies closely.' },
  ];
  createScene({
    root: $('#pl-detail'), captionEl: $('#pl-caption'), controlsEl: $('#pl-controls'), interval: 3800,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        $('#pl-who').innerHTML = s.who[0] ? `Login attempt · username <b>${s.who[0]}</b> · password <b>${s.who[1]}</b>` : 'Comparing the two failed attempts';
        const cls = { a: 'active', d: 'done', f: 'fail', s: 'skip' };
        $('#pl-pipe').innerHTML = stages.map((n, i) => `<li class="${cls[s.st[i]] || ''}"><b>${i + 1} · ${n}</b></li>`).join('');
        $('#pl-detail').innerHTML = s.d;
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 6 · Café login bench
 * ------------------------------------------------------------------ */
(function bench() {
  const newId = idMaker(2026);
  const sessions = new Map(); // id → username
  let cookie = null; // the browser's session cookie value
  let path = '/login'; let notice = ''; let form = { u: '', p: '' };

  const cookieHdr = () => (cookie ? [['Cookie', `session=${cookie}`]] : []);
  const who = () => (cookie && sessions.has(cookie) ? findMember(sessions.get(cookie)) : null);
  function stepsHtml(list) { $('#lb-steps').innerHTML = list.map((s) => `<li class="${s.ok === true ? 'ok' : s.ok === false ? 'bad' : 'info'}">${s.ok === true ? '✔' : s.ok === false ? '✘' : '•'} ${escapeHtml(s.t)}</li>`).join(''); }

  /** Server side of a GET for a page. Returns { status, steps, page, headers }. */
  function serveGet(p) {
    const m = who(); const steps = [{ ok: null, t: `Request for ${p}` }];
    steps.push(m ? { ok: true, t: `Session cookie found: this is ${m.name} (${m.role})` } : { ok: null, t: 'No valid session cookie: not logged in' });
    if (p === '/login') { steps.push({ ok: true, t: 'Anyone may see the login page' }); return { status: '200 OK', steps, page: 'login' }; }
    if (!m) { steps.push({ ok: false, t: 'This page needs a logged-in member' }); return { status: '401 Unauthorized', steps, page: 'need-login' }; }
    if (p === '/my-account') { steps.push({ ok: true, t: 'Members may see their own account' }); return { status: '200 OK', steps, page: 'account' }; }
    if (p === '/staff') {
      if (m.role === 'staff') { steps.push({ ok: true, t: 'Role is staff: allowed' }); return { status: '200 OK', steps, page: 'staff' }; }
      steps.push({ ok: false, t: 'Role is member: the staff room needs staff' }); return { status: '403 Forbidden', steps, page: 'forbidden' };
    }
    return { status: '404 Not Found', steps, page: 'missing' };
  }
  function pageHtml(kind) {
    const m = who();
    const nav = m ? `<div class="cafe-nav"><a href="#" data-go="/my-account">My account</a><a href="#" data-go="/staff">Staff room</a><a href="#" data-act="logout">Log out</a></div>` : '<div class="cafe-nav"><a href="#" data-go="/login">Log in</a><a href="#" data-go="/my-account">My account</a><a href="#" data-go="/staff">Staff room</a></div>';
    if (kind === 'login') {
      return `${nav}<div class="cafe-page"><h5>☕ Member login</h5>
        <label class="real-field">Username <input id="lb-u" value="${escapeHtml(form.u)}" autocomplete="off" spellcheck="false" maxlength="20"></label>
        <label class="real-field">Password <input id="lb-p" type="password" value="${escapeHtml(form.p)}" autocomplete="off" maxlength="24"></label>
        <button type="button" class="cafe-btn" data-act="login">Log in</button>
        ${notice ? `<p class="cafe-msg">${escapeHtml(notice)}</p>` : ''}</div>`;
    }
    if (kind === 'account') return nav + cafePage('account', { user: m.username });
    if (kind === 'staff') return `${nav}<div class="cafe-page"><h5>🔒 Staff room</h5><p style="font-size:.85rem;margin:0">Today's prices: flat white $3.40 · croissant $2.10</p></div>`;
    if (kind === 'forbidden') return `${nav}<div class="cafe-page"><h5>403 · Not allowed</h5><p style="font-size:.85rem;margin:0">You're logged in as ${escapeHtml(m.name)}, but this page is for staff only.</p></div>`;
    if (kind === 'need-login') return `${nav}<div class="cafe-page"><h5>401 · Please log in</h5><p style="font-size:.85rem;margin:0">We don't know who you are yet. <a href="#" data-go="/login">Log in</a> first.</p></div>`;
    return `${nav}<div class="cafe-page"><h5>404</h5></div>`;
  }
  function showPage(kind) { $('#lb-url').textContent = `cafe.example${path}`; $('#lb-page').innerHTML = pageHtml(kind); }

  function get(p, extraMsgs = [], note = '') {
    const req = httpHtml({ first: reqLine('GET', p), headers: [['Host', 'cafe.example'], ...cookieHdr()] });
    const r = serveGet(p);
    path = p;
    const res = httpHtml({ first: resLine(r.status), headers: [['Content-Type', 'text/html']], body: `&lt;html&gt; … ${r.page} page … &lt;/html&gt;` });
    stepsHtml(r.steps);
    $('#lb-convo').innerHTML = [...extraMsgs, msg('req', req, note), msg('res', res)].join('');
    showPage(r.page);
  }
  function login() {
    form = { u: $('#lb-u').value.trim(), p: $('#lb-p').value };
    const body = `username=${formEncode(form.u)}&password=${formEncode(form.p)}`;
    const req = msg('req', httpHtml({ first: reqLine('POST', '/login'), headers: [['Host', 'cafe.example'], ['Content-Type', 'application/x-www-form-urlencoded'], ['Content-Length', String(byteLen(body))], ...cookieHdr()], body: escapeHtml(body) }));
    const r = loginSteps(form.u, form.p);
    if (!r.ok) {
      notice = FAIL_MSG; path = '/login';
      stepsHtml([...r.steps, { ok: null, t: 'Reply: show the login page again with a message' }]);
      $('#lb-convo').innerHTML = req + msg('res', httpHtml({ first: resLine('200 OK'), headers: [['Content-Type', 'text/html']], body: `… &lt;p class="error"&gt;${escapeHtml(FAIL_MSG)}&lt;/p&gt; …` }));
      showPage('login');
      return;
    }
    const id = newId(16); sessions.set(id, r.m.username); cookie = id; notice = ''; form = { u: '', p: '' };
    const res = msg('res', httpHtml({ first: resLine('302 Found'), headers: [['Location', mark('/my-account')], ['Set-Cookie', mark(`session=${id}`)]] }));
    get('/my-account', [req, res], 'followed the redirect automatically');
    const follow = [...$('#lb-steps').innerHTML.matchAll(/<li[\s\S]*?<\/li>/g)].map((x) => x[0]).join('');
    stepsHtml([...r.steps, { ok: null, t: 'Reply: 302 redirect to /my-account, with a session cookie' }]);
    $('#lb-steps').innerHTML += `<li class="sep">Then, for the redirect:</li>${follow}`;
  }
  function logout() {
    const req = msg('req', httpHtml({ first: reqLine('POST', '/logout'), headers: [['Host', 'cafe.example'], ...cookieHdr()] }));
    const name = who()?.name;
    sessions.delete(cookie);
    const res = msg('res', httpHtml({ first: resLine('302 Found'), headers: [['Location', '/login'], ['Set-Cookie', mark('session=; Max-Age=0')]] }));
    cookie = null; notice = '';
    get('/login', [req, res], 'followed the redirect automatically');
    $('#lb-steps').innerHTML = `<li class="ok">✔ Logout: ended ${name ? `${escapeHtml(name)}'s` : 'the'} session on the server</li><li class="info">• Reply: 302 to /login, and tell the browser to delete its cookie</li><li class="sep">Then, for the redirect:</li>${$('#lb-steps').innerHTML}`;
  }

  $('#lb-page').addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]'); const act = e.target.closest('[data-act]');
    if (go) { e.preventDefault(); notice = ''; get(go.dataset.go); }
    if (act) { e.preventDefault(); if (act.dataset.act === 'login') login(); if (act.dataset.act === 'logout') logout(); }
  });
  $('#lb-page').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('#lb-u, #lb-p')) login(); });
  $('#lb-page').addEventListener('input', (e) => { if (e.target.id === 'lb-u') form.u = e.target.value; if (e.target.id === 'lb-p') form.p = e.target.value; });

  $('#lb-card').innerHTML = `<tr><th>username</th><th>password</th><th>role</th></tr>${MEMBERS.map((m) => `<tr data-u="${m.username}"><td>${m.username}</td><td>${m.password}</td><td>${m.role}</td></tr>`).join('')}`;
  $('#lb-card').addEventListener('click', (e) => {
    const r = e.target.closest('[data-u]'); if (!r) return;
    const m = findMember(r.dataset.u); form = { u: m.username, p: m.password };
    if (path !== '/login' || who()) { $('#lb-steps').innerHTML = '<li class="info">• Log out (or open the login page) first, then pick a member.</li>'; return; }
    showPage('login');
  });
  get('/login');
  $('#lb-steps').innerHTML = '<li class="info">• Pick a member from the practice card, or type your own, then press Log in.</li>';
  $('#lb-convo').innerHTML = '<p class="result-meta">Messages appear here.</p>';
})();

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'Maya is logged in, but the staff page refuses her with <code>403 Forbidden</code>. Which check said no?',
    options: [
      { text: 'Authorisation: what she\'s allowed to do', correct: true, feedback: 'The site knows exactly who she is. Her member role just isn\'t allowed on staff pages.' },
      { text: 'Authentication: who she is', correct: false, feedback: 'Authentication already passed when she logged in. A failed authentication would be 401, “log in first”.' },
      { text: 'Neither: 403 means the page is missing', correct: false, feedback: 'A missing page is 404. 403 means “we know who you are, and the answer is no”.' },
      { text: 'Her password was wrong', correct: false, feedback: 'She\'s already logged in, so her password was right. This is about permissions.' },
    ],
  },
  {
    prompt: 'Which kind of proof is a code from an authenticator app on your phone?',
    options: [
      { text: 'Something you have', correct: true, feedback: 'The code comes from the phone you\'re holding. Without the phone, there\'s no code.' },
      { text: 'Something you know', correct: false, feedback: 'You don\'t remember the code; the app makes a new one every 30 seconds. It proves you have the phone.' },
      { text: 'Something you are', correct: false, feedback: '“Are” means part of your body, like a fingerprint. A phone isn\'t.' },
      { text: 'It isn\'t a kind of proof', correct: false, feedback: 'It\'s a very common second factor: it proves you have your phone.' },
    ],
  },
  {
    prompt: 'After a login, the reply is <code>302 Found</code> with <code>Location: /my-account</code>. What happens next?',
    options: [
      { text: 'The browser requests /my-account by itself', correct: true, feedback: 'Browsers follow redirects automatically: a second request, with no click needed.' },
      { text: 'The visitor has to click a link to /my-account', correct: false, feedback: 'No click needed: the browser reads Location and goes there itself.' },
      { text: 'The server sends the account page in the same reply', correct: false, feedback: 'A 302 reply carries directions, not the page. The page comes back with the next request.' },
      { text: 'The login is cancelled', correct: false, feedback: '3xx isn\'t an error. It means “look elsewhere”.' },
    ],
  },
  {
    prompt: 'In this JSON, what is the value of <code>ids</code>?',
    code: '{"ids": [3, 5, 8]}',
    options: [
      { text: 'A list of three numbers', correct: true, feedback: 'Square brackets make a list; the items are bare, so they\'re numbers.' },
      { text: 'The text "3, 5, 8"', correct: false, feedback: 'Text would be in double quotes. These are square brackets: a list.' },
      { text: 'The number 358', correct: false, feedback: 'The commas separate three different items in a list.' },
      { text: 'An object', correct: false, feedback: 'Objects use { } and named values. [ ] is a list.' },
    ],
  },
  {
    prompt: 'In the café\'s login steps, what comes straight after <em>finding the account</em>?',
    options: [
      { text: 'Checking the password', correct: true, feedback: 'Read → find the account → check the password → decide → reply.' },
      { text: 'Starting a session', correct: false, feedback: 'A session only starts once the password has been checked, in the decide step.' },
      { text: 'Sending the redirect', correct: false, feedback: 'The reply is the last step, after the check and the decision.' },
      { text: 'Reading the username', correct: false, feedback: 'Reading comes first, before the account can be found.' },
    ],
  },
], { pick: 2 });

initPageChrome();
