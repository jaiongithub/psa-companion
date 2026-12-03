// Module 2 · Staying signed in: page wiring.
import { findMember, escapeHtml, mark, httpHtml, reqLine, resLine, idMaker, msg, kvTable } from './cafe.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const IDLE = 30; // minutes without a request before a session ends
/** Simulated time is counted in minutes; minute 600 is 10:00 on day 1. */
function clock(t) {
  const day = Math.floor(t / 1440) + 1; const m = t % 1440;
  return `Day ${day} · ${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
const hhmm = (t) => clock(t).split(' · ')[1];
const short = (id) => `${id.slice(0, 8)}…`;
const jarHtml = (items, fresh = '') => (items.length ? items.map(([k, v, note]) => `<span class="cookie${k === fresh ? ' fresh' : ''}">🍪 ${escapeHtml(k)}=${escapeHtml(v)}${note ? ` <small>${escapeHtml(note)}</small>` : ''}</span>`).join('') : '<span class="result-meta">The jar is empty.</span>');
function stepsList(el, list) {
  el.innerHTML = list.map((s) => `<li class="${s.ok === true ? 'ok' : s.ok === false ? 'bad' : s.sep ? 'sep' : 'info'}">${s.sep ? '' : s.ok === true ? '✔ ' : s.ok === false ? '✘ ' : '• '}${escapeHtml(s.t)}</li>`).join('');
}

/* ------------------------------------------------------------------ *
 * 1 · A server with no memory
 * ------------------------------------------------------------------ */
(function forgetScene() {
  const loginReq = msg('req', httpHtml({ first: reqLine('POST', '/login'), headers: [['Host', 'cafe.example']], body: 'username=maya&amp;password=latte-art-7' }));
  const loginRes = msg('res', httpHtml({ first: resLine('200 OK'), headers: [['Content-Type', 'text/html']], body: '&lt;h1&gt;Welcome, Maya!&lt;/h1&gt;' }));
  const accReq = msg('req', httpHtml({ first: reqLine('GET', '/my-account'), headers: [['Host', 'cafe.example'], ['Cookie', '<span class="result-meta">(nothing)</span>']] }));
  const accRes = msg('res', httpHtml({ first: resLine('401 Unauthorized'), headers: [['Content-Type', 'text/html']], body: '&lt;h1&gt;Please log in&lt;/h1&gt;' }));
  const page = (h, p) => `<div class="cafe-page"><h5>${h}</h5><p style="font-size:.85rem;margin:0">${p}</p></div>`;
  const steps = [
    { url: 'cafe.example/login', page: page('☕ Member login', 'maya · ••••••••'), convo: '', mem: '', caption: 'Imagine a café website with <b>no sessions</b>. Maya fills in the login form.' },
    { url: 'cafe.example/login', page: page('Welcome, Maya!', 'Your password was right.'), convo: loginReq + loginRes, mem: '<span class="mem-item">Handling a login from <b>maya</b>: password ✔</span>', caption: 'The server checks her password and replies “Welcome, Maya!”. While it handles the request, it knows who she is.' },
    { url: 'cafe.example/login', page: page('Welcome, Maya!', 'Your password was right.'), convo: loginRes, mem: '', caption: 'The reply has gone. The server <b>forgets everything</b> about that request. Its memory box is empty again.' },
    { url: 'cafe.example/my-account', page: page('401 · Please log in', 'We don\'t know who you are.'), convo: accReq + accRes, mem: '<span class="mem-item">A request for /my-account… <b>from whom?</b></span>', caption: 'Maya clicks <b>My account</b>. The new request carries nothing the server recognises, so to the server she\'s a stranger: <b>401</b>.' },
    { url: 'cafe.example/my-account', page: page('401 · Please log in', 'We don\'t know who you are.'), convo: accReq + accRes, mem: '<span class="mem-item">💡 Needed: something to recognise Maya by, in every request</span>', caption: 'The fix: after a login, give the browser something to send back with <b>every</b> request. That\'s a session, next.' },
  ];
  createScene({
    root: $('#fg-convo'), captionEl: $('#fg-caption'), controlsEl: $('#fg-controls'), interval: 3800,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        $('#fg-url').textContent = s.url; $('#fg-page').innerHTML = s.page;
        $('#fg-convo').innerHTML = s.convo || '<p class="result-meta">No messages yet.</p>';
        $('#fg-mem').innerHTML = s.mem || '<span class="result-meta">(nothing)</span>';
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 2 · The coat-check ticket
 * ------------------------------------------------------------------ */
(function sessionScene() {
  const id = '9f2c7a1e5b3d8064';
  const row = (cls = '') => kvTable(['session ID', 'user', 'last seen'], [{ cls, cells: [`<code>${short(id)}</code>`, 'maya', cls === 'hl-row' ? '10:01' : '10:00'] }]);
  const empty = kvTable(['session ID', 'user', 'last seen'], []);
  const loginReq = msg('req', httpHtml({ first: reqLine('POST', '/login'), headers: [['Host', 'cafe.example']], body: 'username=maya&amp;password=latte-art-7' }));
  const setRes = msg('res', httpHtml({ first: resLine('302 Found'), headers: [['Location', '/my-account'], ['Set-Cookie', mark(`session=${id}`)]] }));
  const nextReq = msg('req', httpHtml({ first: reqLine('GET', '/my-account'), headers: [['Host', 'cafe.example'], ['Cookie', mark(`session=${id}`)]] }));
  const okRes = msg('res', httpHtml({ first: resLine('200 OK'), headers: [['Content-Type', 'text/html']], body: '&lt;h1&gt;Hi Maya ☕&lt;/h1&gt;' }));
  const steps = [
    { jar: [], table: empty, convo: loginReq, caption: 'Maya logs in. Her browser\'s cookie jar is empty, and so is the server\'s session table.' },
    { jar: [], table: row('fresh-row'), convo: loginReq, caption: 'The password is right, so the server writes a <b>session record</b>: a new random ID, who it belongs to, and when.' },
    { jar: [['session', short(id)]], fresh: 'session', table: row(), convo: setRes, caption: 'The reply carries <b>only the ID</b> in <code>Set-Cookie</code>. The browser puts it in its cookie jar.' },
    { jar: [['session', short(id)]], table: row(), convo: nextReq, caption: 'Maya clicks My account. The browser automatically adds <code>Cookie: session=9f2c…</code> to the request.' },
    { jar: [['session', short(id)]], table: row('hl-row'), convo: nextReq + okRes, caption: 'The server <b>looks up</b> the ID in its table, finds Maya\'s row, updates “last seen”, and replies with her page.' },
    { jar: [['session', short(id)]], table: row('hl-row'), convo: okRes, caption: 'Like a coat-check ticket: the cookie is just a number. Maya\'s name, stamps and everything else stay on the server.' },
  ];
  createScene({
    root: $('#ss-convo'), captionEl: $('#ss-caption'), controlsEl: $('#ss-controls'), interval: 3800,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => { $('#ss-jar').innerHTML = jarHtml(s.jar, s.fresh); $('#ss-table').innerHTML = s.table; $('#ss-convo').innerHTML = s.convo; },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 3 · Two browsers, one server
 * ------------------------------------------------------------------ */
(function twoBrowsers() {
  const newId = idMaker(311);
  const sessions = []; // { id, user, created, last }
  let t = 600; let hit = null;
  const devices = {
    maya: { label: '💻 Maya\'s laptop', user: 'maya', cookie: null, page: 'login', path: '/login' },
    leo: { label: '📱 Leo\'s phone', user: 'leo', cookie: null, page: 'login', path: '/login' },
  };
  function renderDevice(key) {
    const d = devices[key]; const m = findMember(d.user);
    let body;
    if (d.page === 'account') body = `<b>Hi ${m.name} ☕</b><br><span style="font-size:.8rem">${m.stamps} of 10 stamps</span>`;
    else if (d.page === 'denied') body = '<b>401 · Please log in</b>';
    else body = `<b>☕ Member login</b><br><span style="font-size:.8rem">${m.username} · ••••••</span>`;
    $(`#tw-${key}`).innerHTML = `
      <div class="device-head">${d.label}</div>
      <div class="mock-browser"><div class="bar"><span class="dot"></span><span class="dot"></span><span class="dot"></span><div class="url">cafe.example${d.path}</div></div><div class="body" style="min-height:70px;font-size:.88rem">${body}</div></div>
      <div class="tries" style="margin:.5rem 0 .3rem">
        <button type="button" class="chip" data-dev="${key}" data-a="login"${d.cookie ? ' disabled' : ''}>Log in</button>
        <button type="button" class="chip" data-dev="${key}" data-a="account">My account</button>
        <button type="button" class="chip" data-dev="${key}" data-a="logout"${d.cookie ? '' : ' disabled'}>Log out</button>
      </div>
      <div class="jar" style="margin-top:0">${jarHtml(d.cookie ? [['session', short(d.cookie)]] : [])}</div>`;
  }
  function render() {
    renderDevice('maya'); renderDevice('leo');
    $('#tw-table').innerHTML = kvTable(['session ID', 'user', 'created', 'last seen'], sessions.map((s) => ({ cls: s.id === hit ? 'hl-row' : '', cells: [`<code>${short(s.id)}</code>`, s.user, hhmm(s.created), hhmm(s.last)] })));
  }
  function act(key, a) {
    const d = devices[key]; const m = findMember(d.user); t += 1; hit = null;
    if (a === 'login') {
      const id = newId(16); sessions.push({ id, user: d.user, created: t, last: t });
      d.cookie = id; d.page = 'account'; d.path = '/my-account'; hit = id;
      $('#tw-line').innerHTML = `${d.label} logged in as <b>${m.name}</b>. The server added a row and sent back <code>session=${short(id)}</code>.`;
    } else if (a === 'account') {
      const s = sessions.find((x) => x.id === d.cookie);
      d.path = '/my-account';
      if (s) { s.last = t; hit = s.id; d.page = 'account'; $('#tw-line').innerHTML = `${d.label} sent <code>session=${short(s.id)}</code> → matched the row for <b>${s.user}</b> → 200, ${s.user === 'maya' ? 'Maya' : 'Leo'}'s page.`; } else { d.page = 'denied'; $('#tw-line').innerHTML = `${d.label} sent <b>no session cookie</b> → nothing to look up → 401.`; }
    } else {
      const i = sessions.findIndex((x) => x.id === d.cookie);
      if (i >= 0) sessions.splice(i, 1);
      $('#tw-line').innerHTML = `${d.label} logged out. Its row is gone from the table and its cookie is gone from its jar. ${sessions.length ? 'The other row is untouched.' : ''}`;
      d.cookie = null; d.page = 'login'; d.path = '/login';
    }
    render();
  }
  $('#two').addEventListener('click', (e) => { const b = e.target.closest('[data-dev]'); if (b && !b.disabled) act(b.dataset.dev, b.dataset.a); });
  render();
  $('#tw-line').innerHTML = 'Log both people in, then press <b>My account</b> on each and watch which row lights up.';
})();

/* ------------------------------------------------------------------ *
 * 4 · Session lifetime
 * ------------------------------------------------------------------ */
(function lifetime() {
  const newId = idMaker(4242);
  let t = 600; let session = null; let cookie = null; let oldId = null; let note = '';
  const actions = [
    ['login', 'Log in'], ['account', 'Open My account'], ['w10', 'Wait 10 minutes'], ['w25', 'Wait 25 minutes'], ['logout', 'Log out'], ['old', 'Send the old ID anyway'],
  ];
  function tidy() {
    if (session && t - session.last > IDLE) { note = `The session sat unused for more than ${IDLE} minutes, so the server removed it.`; session = null; }
  }
  function render(log = '') {
    $('#lt-clock').textContent = `🕙 ${clock(t)}`;
    $('#lt-actions').innerHTML = actions.map(([k, l]) => {
      const live = session && cookie === session.id;
      const off = (k === 'login' && live) || (k === 'logout' && !cookie) || (k === 'old' && (!oldId || cookie));
      return `<button type="button" class="chip" data-a="${k}"${off ? ' disabled' : ''}>${l}</button>`;
    }).join('');
    $('#lt-jar').innerHTML = jarHtml(cookie ? [['session', short(cookie)]] : []);
    $('#lt-table').innerHTML = kvTable(['session ID', 'user', 'last seen', 'times out at'], session ? [{ cells: [`<code>${short(session.id)}</code>`, 'maya', hhmm(session.last), hhmm(session.last + IDLE)] }] : []);
    if (log) $('#lt-log').innerHTML = log;
  }
  function request(id, label = 'My account') {
    const req = msg('req', httpHtml({ first: reqLine('GET', '/my-account'), headers: [['Host', 'cafe.example'], ...(id ? [['Cookie', `session=${short(id)}`]] : [])] }), label === 'old' ? 'an old copy of the ID' : '');
    if (session && id === session.id) {
      session.last = t;
      return req + msg('res', httpHtml({ first: resLine('200 OK'), headers: [['Content-Type', 'text/html']], body: '&lt;h1&gt;Hi Maya ☕&lt;/h1&gt;' })) + `<p class="result-meta">Found the row: it's Maya. “Last seen” moved to ${hhmm(t)}, so the ${IDLE}-minute countdown starts again.</p>`;
    }
    const why = !id ? 'No cookie, so nothing to look up.' : 'The server looked for that ID and found no row.';
    return req + msg('res', httpHtml({ first: resLine('401 Unauthorized'), headers: [['Content-Type', 'text/html']], body: '&lt;h1&gt;Please log in&lt;/h1&gt;' })) + `<p class="result-meta">${why}${note ? ` ${note}` : ''} An ID only works while the server still has its row.</p>`;
  }
  $('#lt-actions').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a; let log = '';
    if (a === 'login') {
      t += 1; note = '';
      session = { id: newId(16), last: t }; cookie = session.id; oldId = null;
      log = msg('req', httpHtml({ first: reqLine('POST', '/login'), headers: [['Host', 'cafe.example']], body: 'username=maya&amp;password=…' }))
        + msg('res', httpHtml({ first: resLine('302 Found'), headers: [['Location', '/my-account'], ['Set-Cookie', mark(`session=${short(session.id)}`)]] }));
    } else if (a === 'account') { t += 1; tidy(); log = request(cookie); } else if (a === 'w10' || a === 'w25') {
      t += a === 'w10' ? 10 : 25; tidy();
      log = `<p class="result-meta">⏩ ${a === 'w10' ? 10 : 25} minutes pass with no clicks. ${note || (session ? `The session is still there until ${hhmm(session.last + IDLE)}.` : 'There\'s no session to time out.')}</p>`;
    } else if (a === 'logout') {
      t += 1; tidy(); oldId = cookie;
      const req = msg('req', httpHtml({ first: reqLine('POST', '/logout'), headers: [['Host', 'cafe.example'], ['Cookie', `session=${short(cookie)}`]] }));
      const had = !!session; session = null; cookie = null; note = '';
      log = req + msg('res', httpHtml({ first: resLine('302 Found'), headers: [['Location', '/login'], ['Set-Cookie', mark('session=; Max-Age=0')]] }))
        + `<p class="result-meta">${had ? 'The server deleted the session row.' : 'The session had already timed out.'} <code>Max-Age=0</code> told the browser to delete its cookie too.</p>`;
    } else if (a === 'old') { t += 1; log = request(oldId, 'old'); }
    render(log);
  });
  render('<p class="result-meta">Start by logging in.</p>');
})();

/* ------------------------------------------------------------------ *
 * 5 · Three ID makers
 * ------------------------------------------------------------------ */
(function idMakers() {
  let kind = 'random'; let n = 0;
  const users = ['maya', 'leo', 'priya', 'sam'];
  const rand = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const info = {
    count: { w: 4, label: 'Very predictable', note: 'Each ID is simply the one before plus 1. Anyone who saw one ID would know the others.' },
    name: { w: 10, label: 'Very predictable', note: 'Built from a username and a counter: things that are easy to know or work out.' },
    random: { w: 100, label: 'Unpredictable', note: '128 random bits, written as 32 hex characters: about 3.4 × 10³⁸ possible IDs. Earlier IDs say nothing about the next one.' },
  };
  function make() {
    const out = [];
    for (let i = 0; i < 5; i++, n++) out.push(kind === 'count' ? String(1001 + n) : kind === 'name' ? `${users[n % 4]}-${n + 1}` : rand());
    return out;
  }
  function run(reset = false) {
    if (reset) n = 0;
    $('#id-list').innerHTML = make().map((x) => `<li><code>${x}</code></li>`).join('');
    const f = info[kind];
    $('#id-meter').innerHTML = `<span>Unpredictable?</span><div class="meter-bar"><div style="width:${f.w}%;background:${f.w > 50 ? 'var(--good)' : 'var(--bad)'}"></div></div><b style="color:${f.w > 50 ? 'var(--good)' : 'var(--bad)'}">${f.label}</b>`;
    $('#id-note').textContent = f.note;
  }
  $('#id-kind').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    kind = b.dataset.k; $('#id-kind').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run(true);
  });
  $('#id-more').addEventListener('click', () => run());
  run(true);
})();

/* ------------------------------------------------------------------ *
 * 6 · Cookie settings explorer
 * ------------------------------------------------------------------ */
(function settings() {
  const ids = ['#ck-httponly', '#ck-secure', '#ck-samesite', '#ck-age', '#ck-path'];
  function run() {
    const httpOnly = $('#ck-httponly').checked; const secure = $('#ck-secure').checked;
    const ss = $('#ck-samesite').value; const age = $('#ck-age').value; const path = $('#ck-path').value;
    const parts = ['session=9f2c7a1e…', `Path=${path}`];
    if (age) parts.push(`Max-Age=${age}`);
    if (httpOnly) parts.push('HttpOnly');
    if (secure) parts.push('Secure');
    if (ss) parts.push(`SameSite=${ss}`);
    $('#ck-line').innerHTML = `<span class="hn">Set-Cookie:</span> ${parts.map((p, i) => (i ? mark(p) : escapeHtml(p))).join('; ')}`;
    if (ss === 'None' && !secure) {
      $('#ck-sits').innerHTML = '<div class="error-box"><b>The browser refuses this cookie.</b><br>SameSite=None is only accepted together with Secure, so the cookie isn\'t stored at all and nothing below would get it.</div>';
      return;
    }
    const eff = ss || 'Lax';
    const sits = [
      ['Maya opens https://cafe.example/account', true, path === '/' ? 'Path=/ covers every page.' : 'Path=/account covers this page.'],
      ['Maya opens https://cafe.example/menu', path === '/', path === '/' ? 'Path=/ covers every page.' : 'Path=/account only covers /account and the pages under it.'],
      ['The page\'s own script reads document.cookie', !httpOnly, httpOnly ? 'HttpOnly hides it from scripts. Requests still carry it.' : 'Without HttpOnly, page scripts can read it.'],
      ['A page is loaded over plain http:// (not encrypted)', !secure, secure ? 'Secure: only sent over https.' : 'Without Secure, it goes over unencrypted connections too.'],
      ['Maya closes the browser and opens it tomorrow', age === '2592000', age === '2592000' ? 'Kept for 30 days.' : age === '3600' ? 'Max-Age=3600 ran out after 1 hour.' : 'No Max-Age: deleted when the browser closed.'],
      ['Maya follows a link to cafe.example from another website', eff !== 'Strict', eff === 'Strict' ? 'Strict: never sent when another site sends you here.' : `${ss ? '' : 'Not set, so treated as Lax. '}${eff}: sent when following an ordinary link.`],
      ['A form on another website posts to cafe.example', eff === 'None', eff === 'None' ? 'None: sent even from other websites.' : `${eff}: not sent with a POST that started on another site.`],
    ];
    $('#ck-sits').innerHTML = sits.map(([s, ok, why]) => `<div class="sit ${ok ? 'ok' : 'no'}"><b>${ok ? '✔ gets the cookie' : '✘ no cookie'}</b><span>${escapeHtml(s)}</span><small>${escapeHtml(why)}</small></div>`).join('');
  }
  ids.forEach((s) => $(s).addEventListener('change', run));
  run();
})();

/* ------------------------------------------------------------------ *
 * 7 · Remember me
 * ------------------------------------------------------------------ */
(function rememberMe() {
  const newId = idMaker(77);
  const DAYS30 = 30 * 1440;
  let t = 600; let open = true; let page = 'login'; let stay = true;
  let jar = []; // { name, value, until|null }
  let sessions = []; // { id, last }
  let tokens = [{ token: newId(24), device: '📱 Maya\'s phone', created: t - 5 * 1440, until: t + 25 * 1440 }];
  const laptop = '💻 Maya\'s laptop';
  const actions = () => (open
    ? [['visit', 'Visit cafe.example'], ['close', 'Close the browser'], ['w2', 'Wait 2 days'], ['w31', 'Wait 31 days']]
    : [['reopen', 'Reopen browser and visit cafe.example'], ['w2', 'Wait 2 days'], ['w31', 'Wait 31 days']]);
  const cookie = (n) => jar.find((c) => c.name === n);
  function expire() {
    jar = jar.filter((c) => c.until === null || c.until > t);
    sessions = sessions.filter((s) => t - s.last <= IDLE);
    tokens = tokens.filter((x) => x.until > t);
  }
  function render(steps) {
    $('#rm-clock').textContent = `🕙 ${clock(t)}`;
    $('#rm-browser').classList.toggle('closed', !open);
    $('#rm-url').textContent = open ? `cafe.example${page === 'account' ? '/my-account' : '/login'}` : '';
    if (!open) $('#rm-page').innerHTML = '<div class="closed-msg">Browser closed. Cookies without Max-Age were deleted.</div>';
    else if (page === 'account') $('#rm-page').innerHTML = '<div class="cafe-page"><h5>Hi Maya ☕</h5><p style="font-size:.85rem;margin:.2rem 0 .6rem">7 of 10 stamps</p><button type="button" class="cafe-btn" data-a="logout">Log out</button> <button type="button" class="cafe-btn alt" data-a="everywhere">Sign out everywhere</button></div>';
    else $('#rm-page').innerHTML = `<div class="cafe-page"><h5>☕ Member login</h5><div class="fake-field">Username <span>maya</span></div><div class="fake-field">Password <span>•••••••••••</span></div><label style="display:flex;gap:.4rem;align-items:center;font-size:.85rem;margin:.2rem 0 .5rem"><input type="checkbox" id="rm-stay"${stay ? ' checked' : ''}> Stay signed in</label><button type="button" class="cafe-btn" data-a="login">Log in</button></div>`;
    $('#rm-actions').innerHTML = actions().map(([k, l]) => `<button type="button" class="chip" data-a="${k}">${l}</button>`).join('');
    $('#rm-jar').innerHTML = jarHtml(jar.map((c) => [c.name, short(c.value), c.until === null ? 'until browser closes' : `until ${clock(c.until)}`]));
    $('#rm-sessions').innerHTML = kvTable(['session ID', 'user', 'last seen'], sessions.map((s) => ({ cells: [`<code>${short(s.id)}</code>`, 'maya', clock(s.last)] })));
    $('#rm-tokens').innerHTML = kvTable(['token', 'device', 'expires'], tokens.map((x) => ({ cls: x.hit ? 'hl-row' : '', cells: [`🔒 <code>${short(x.token)}</code>`, x.device, clock(x.until)] })));
    tokens.forEach((x) => { delete x.hit; });
    if (steps) stepsList($('#rm-steps'), steps);
  }
  function visit() {
    const steps = [{ t: `GET /my-account with ${jar.length ? jar.map((c) => c.name).join(' + ') : 'no'} cookie${jar.length === 1 ? '' : 's'}` }];
    const sc = cookie('session'); const s = sc && sessions.find((x) => x.id === sc.value);
    if (s) { s.last = t; page = 'account'; steps.push({ ok: true, t: 'Session found: it\'s Maya. Show her page.' }); return steps; }
    steps.push({ ok: null, t: sc ? 'Session cookie sent, but its session has ended' : 'No session cookie' });
    const rc = cookie('remember'); const tok = rc && tokens.find((x) => x.token === rc.value);
    if (tok) {
      tok.hit = true;
      const id = newId(16); sessions.push({ id, last: t });
      jar = jar.filter((c) => c.name !== 'session'); jar.push({ name: 'session', value: id, until: null });
      page = 'account';
      steps.push({ ok: true, t: `Remember cookie found: its token belongs to Maya (${tok.device.replace(/^\S+\s/u, '')})` });
      steps.push({ ok: true, t: 'Started a fresh session and sent a new session cookie' });
      return steps;
    }
    steps.push({ ok: false, t: rc ? 'Remember cookie sent, but its token is no longer on the server' : 'No remember cookie either' });
    steps.push({ ok: null, t: 'Not logged in: show the login page' });
    page = 'login';
    return steps;
  }
  function handle(a) {
    let steps;
    if (a === 'login') {
      stay = $('#rm-stay') ? $('#rm-stay').checked : stay; t += 1;
      const id = newId(16); sessions.push({ id, last: t });
      jar = jar.filter((c) => c.name !== 'session'); jar.push({ name: 'session', value: id, until: null });
      steps = [{ ok: true, t: 'Password checked: started a session' }, { t: 'Set-Cookie: session=… (no Max-Age)' }];
      if (stay) {
        const token = newId(24); tokens.push({ token, device: laptop, created: t, until: t + DAYS30 });
        jar = jar.filter((c) => c.name !== 'remember'); jar.push({ name: 'remember', value: token, until: t + DAYS30 });
        steps.push({ ok: true, t: '“Stay signed in” ticked: stored a new random token for this laptop' }, { t: 'Set-Cookie: remember=… ; Max-Age=2592000 (30 days)' });
      }
      page = 'account';
    } else if (a === 'logout' || a === 'everywhere') {
      t += 1;
      const sc = cookie('session'); const rc = cookie('remember');
      if (a === 'everywhere') { sessions = []; tokens = []; } else {
        sessions = sessions.filter((s) => !sc || s.id !== sc.value);
        tokens = tokens.filter((x) => !rc || x.token !== rc.value);
      }
      jar = [];
      page = 'login';
      steps = a === 'everywhere'
        ? [{ ok: true, t: 'Deleted every session and every remember token for Maya, on all devices' }, { t: 'Told this browser to delete both cookies (Max-Age=0)' }, { t: 'Maya\'s phone will have to log in again too' }]
        : [{ ok: true, t: 'Deleted this session and this laptop\'s remember token' }, { t: 'Told the browser to delete both cookies (Max-Age=0)' }, { t: 'Other devices are untouched' }];
    } else if (a === 'close') {
      open = false; const gone = jar.filter((c) => c.until === null).map((c) => c.name);
      jar = jar.filter((c) => c.until !== null);
      steps = [{ t: 'The browser closed.' }, { ok: null, t: gone.length ? `Deleted: ${gone.join(', ')} (no Max-Age)` : 'No cookies needed deleting' }, ...(jar.length ? [{ ok: true, t: `Kept: ${jar.map((c) => c.name).join(', ')} (has Max-Age)` }] : []), { t: 'The server knows nothing about this: its rows stay until they time out' }];
    } else if (a === 'reopen') { open = true; t += 1; expire(); steps = [{ t: 'The browser opened again.' }, ...visit()]; } else if (a === 'visit') { t += 1; expire(); steps = visit(); } else {
      const d = a === 'w2' ? 2 : 31; t += d * 1440; expire();
      steps = [{ t: `⏩ ${d} days pass.` }, { ok: null, t: `Idle sessions ended after ${IDLE} minutes.` }, ...(d === 31 ? [{ ok: null, t: 'Anything with a 30-day lifetime has expired, in the jar and on the server.' }] : [])];
    }
    render(steps);
  }
  $('#remember').addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || !$('#remember').contains(b) || b.closest('#quiz')) return;
    if (b.closest('#rm-page') || b.closest('#rm-actions')) handle(b.dataset.a);
  });
  $('#rm-page').addEventListener('change', (e) => { if (e.target.id === 'rm-stay') stay = e.target.checked; });
  render([{ t: 'Maya\'s phone already has a remember token from 5 days ago. Log in on the laptop, with or without “Stay signed in”.' }]);
})();

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'What does the café\'s session cookie hold?',
    options: [
      { text: 'Just an ID that the server looks up', correct: true, feedback: 'Like a coat-check ticket. Maya\'s details stay in the server\'s session table.' },
      { text: 'Maya\'s username and password', correct: false, feedback: 'The password is only sent once, at login. The cookie is a random ID.' },
      { text: 'Her whole account: name, email, stamps', correct: false, feedback: 'Those stay on the server. The cookie only points to the session record.' },
      { text: 'Nothing: it\'s empty until she logs out', correct: false, feedback: 'It holds the session ID from the moment she logs in.' },
    ],
  },
  {
    prompt: 'Maya logs out. Later, a copy of her old session ID is sent. Why is it refused?',
    options: [
      { text: 'The server deleted the session record, so there\'s nothing to match', correct: true, feedback: 'An ID only works while its row exists. Logging out removes the row.' },
      { text: 'The browser deleted the cookie', correct: false, feedback: 'That happens too, but it isn\'t why a copy is refused. The server-side record is what counts.' },
      { text: 'Session IDs can only be used once', correct: false, feedback: 'The same ID is sent with every request while the session lasts.' },
      { text: 'It isn\'t refused', correct: false, feedback: 'After a proper logout the record is gone, so the ID no longer means anything.' },
    ],
  },
  {
    prompt: 'A cookie is set with <code>HttpOnly</code>. What changes?',
    options: [
      { text: 'Page scripts can\'t read it, but requests still carry it', correct: true, feedback: 'HttpOnly hides the cookie from document.cookie. The browser still sends it to the site.' },
      { text: 'It\'s only sent over https', correct: false, feedback: 'That\'s Secure. HttpOnly is about scripts.' },
      { text: 'It\'s never sent to the server', correct: false, feedback: 'It\'s sent as normal. Only page scripts lose access to it.' },
      { text: 'It\'s deleted when the browser closes', correct: false, feedback: 'That depends on Max-Age/Expires, not HttpOnly.' },
    ],
  },
  {
    prompt: 'A cookie has no <code>Max-Age</code> and no <code>Expires</code>. When does the browser delete it?',
    options: [
      { text: 'When the browser closes', correct: true, feedback: 'That\'s a session cookie. “Stay signed in” cookies add Max-Age so they survive.' },
      { text: 'Never', correct: false, feedback: 'Without a lifetime, the browser keeps it only until it closes.' },
      { text: 'After 30 days', correct: false, feedback: '30 days would need Max-Age=2592000 (or an Expires date).' },
      { text: 'After the next request', correct: false, feedback: 'It\'s sent with every request while the browser stays open.' },
    ],
  },
  {
    prompt: 'Why do websites make session IDs long and random?',
    options: [
      { text: 'So nobody can work out an ID; you only get one by logging in', correct: true, feedback: 'Whoever sends a valid ID is treated as that person, so it must be impossible to work out.' },
      { text: 'So they look tidy in the address bar', correct: false, feedback: 'Session IDs usually live in cookies, not the address. It\'s about being unguessable.' },
      { text: 'Because cookies must be at least 32 characters', correct: false, feedback: 'Cookies can be any length. The length is chosen for unpredictability.' },
      { text: 'To store more information about the user', correct: false, feedback: 'A random ID holds no information at all. That\'s the point.' },
    ],
  },
], { pick: 2 });

initPageChrome();
