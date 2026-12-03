// Module 5 · Extra locks on the door: page wiring.
import { findMember, escapeHtml, mark, byteLen, httpHtml, reqLine, resLine, kvTable, idMaker } from './cafe.js';
import { sha256 } from './hash.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const newId = idMaker(505);
const hhmm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const hhmmss = (sec) => `${String(Math.floor(sec / 3600) % 24).padStart(2, '0')}:${String(Math.floor(sec / 60) % 60).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const logItem = (cls, html) => `<li class="${cls}">${html}</li>`;

/* ------------------------------------------------------------------ *
 * 1 · Two tallies
 * ------------------------------------------------------------------ */
(function counting() {
  const PLACES = { '203.0.113.7': 'Maya’s laptop at home', '198.51.100.4': 'the office network', '198.51.100.23': 'Maya’s phone' };
  const EVENTS = [
    { ip: '203.0.113.7', u: 'maya', cap: 'Maya, at home on her laptop, mistypes her password. Both tallies get a mark: one for the account <b>maya</b>, one for her home address.' },
    { ip: '203.0.113.7', u: 'maya', cap: 'She mistypes again. Both of her tallies reach <b>2</b>.' },
    { ip: '198.51.100.4', u: 'leo', cap: 'At work, Leo mistypes his password. New tallies start: <b>leo</b> on the account side, the office address on the visitor side.' },
    { ip: '198.51.100.4', u: 'priya', cap: 'Priya works in the same office, so her requests come from the <b>same address</b>. Her account starts at 1, but the office address is now at <b>2</b>: it counts both of them.' },
    { ip: '198.51.100.23', u: 'maya', cap: 'Maya tries again from her phone. Her <b>account</b> tally keeps climbing to 3, but the phone’s address starts fresh at 1.' },
  ];
  const THRESHOLD = 5;
  const tally = (map, label) => {
    const rows = Object.entries(map);
    if (!rows.length) return '<div class="tally-empty">No failures counted yet.</div>';
    return rows.map(([k, n]) => `<div class="tally-row"><span class="tally-name">${label(k)}</span><span class="pips">${Array.from({ length: THRESHOLD }, (_, i) => `<i class="${i < n ? 'on' : ''}${i === THRESHOLD - 1 ? ' limit' : ''}"></i>`).join('')}</span><b>${n} / ${THRESHOLD}</b></div>`).join('');
  };
  const steps = [{ cap: 'The café keeps two tallies of failed logins. Each has a threshold of <b>5</b>, marked by the last ring. Press Play.' }, ...EVENTS,
    { cap: 'Counting <b>per account</b> follows one member across all their devices. Counting <b>per address</b> follows one device or network across every account used from it. What happens when a tally reaches its threshold is the next section.' }];
  createScene({
    root: $('#ct-log'), captionEl: $('#ct-caption'), controlsEl: $('#ct-controls'), interval: 3800,
    steps: steps.map((s, i) => ({
      caption: s.cap,
      onEnter: () => {
        const seen = EVENTS.slice(0, Math.min(i, EVENTS.length));
        const acct = {}; const visit = {};
        seen.forEach((e) => { acct[e.u] = (acct[e.u] || 0) + 1; visit[e.ip] = (visit[e.ip] || 0) + 1; });
        $('#ct-log').innerHTML = seen.length ? seen.map((e, j) => logItem(`bad${j === seen.length - 1 && i <= EVENTS.length ? ' now' : ''}`, `✗ <b>${e.u}</b>, wrong password · from <code>${e.ip}</code> <small>(${PLACES[e.ip]})</small>`)).join('') : logItem('sep', 'Nothing yet.');
        $('#ct-acct').innerHTML = tally(acct, (k) => `<code>${k}</code>`);
        $('#ct-visit').innerHTML = tally(visit, (k) => `<code>${k}</code>`);
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 2 · Lockout simulator
 * ------------------------------------------------------------------ */
(function lockout() {
  const LIMIT = 3; const WINDOW = 10; const LOCK = 10;
  const users = ['maya', 'leo'];
  const st = {
    clock: 600, user: null, form: { u: 'maya', p: '' }, notice: '', page: 'login',
    acc: Object.fromEntries(users.map((u) => [u, { fails: [], lockedUntil: null }])),
  };
  const steps = [];
  const recent = (a) => a.fails.filter((t) => st.clock - t < WINDOW);
  const locked = (a) => a.lockedUntil !== null && st.clock < a.lockedUntil;
  const log = (cls, html) => { steps.push(logItem(cls, html)); if (steps.length > 9) steps.splice(0, steps.length - 9); };

  $('#lk-card').innerHTML = `<tr><th>Username</th><th>Password</th></tr>${users.map((u) => `<tr data-u="${u}"><td>${u}</td><td>${escapeHtml(findMember(u).password)}</td></tr>`).join('')}`;
  $('#lk-card').addEventListener('click', (e) => { const r = e.target.closest('[data-u]'); if (!r) return; st.form = { u: r.dataset.u, p: findMember(r.dataset.u).password }; st.page = 'login'; st.notice = ''; render(); });

  function checkUnlocks() {
    users.forEach((u) => {
      const a = st.acc[u];
      if (a.lockedUntil !== null && st.clock >= a.lockedUntil) { a.lockedUntil = null; a.fails = []; log('ok', `🔓 ${hhmm(st.clock)} · The lock on <b>${u}</b> has run out. The account is open again.`); }
    });
  }
  function login() {
    const u = st.form.u; const a = st.acc[u]; const m = findMember(u);
    log('sep', `${hhmm(st.clock)} · POST /login for ${u}`);
    if (locked(a)) {
      log('bad', `🔒 <b>${u}</b> is locked until ${hhmm(a.lockedUntil)}. Refused without checking the password.`);
      st.notice = `This account is locked after too many failed logins. Try again in ${a.lockedUntil - st.clock} minutes.`;
    } else if (st.form.p === m.password) {
      log('ok', '✓ Password correct. Session started, redirect to /my-account.');
      st.user = u; st.page = 'account'; st.notice = ''; st.form.p = '';
    } else {
      a.fails.push(st.clock);
      const n = recent(a).length;
      if (n >= LIMIT) {
        a.lockedUntil = st.clock + LOCK;
        log('bad', `✗ Wrong password: ${n} of ${LIMIT} in the last ${WINDOW} minutes.`);
        log('bad', `🔒 Threshold reached. <b>${u}</b> locked until ${hhmm(a.lockedUntil)}.`);
        st.notice = `Too many failed logins. This account is locked for ${LOCK} minutes.`;
      } else {
        log('bad', `✗ Wrong password: ${n} of ${LIMIT} in the last ${WINDOW} minutes.`);
        st.notice = 'Invalid username or password.';
      }
    }
    st.clock += 1; checkUnlocks(); render();
  }
  function render() {
    $('#lk-clock').textContent = hhmm(st.clock);
    $('#lk-url').textContent = `https://cafe.example${st.page === 'account' ? '/my-account' : '/login'}`;
    if (st.page === 'account') {
      const m = findMember(st.user);
      $('#lk-page').innerHTML = `<div class="cafe-nav"><a href="#" data-act="logout">Log out</a></div><div class="cafe-page"><h5>Hi ${escapeHtml(m.name)} 👋</h5><p>Your loyalty card:</p><div class="stamps">${Array.from({ length: 10 }, (_, i) => `<span class="${i < m.stamps ? 'on' : ''}">☕</span>`).join('')}</div></div>`;
    } else {
      $('#lk-page').innerHTML = `<div class="cafe-page"><h5>☕ Member login</h5>
        <label class="real-field">Username <select id="lk-u">${users.map((u) => `<option${u === st.form.u ? ' selected' : ''}>${u}</option>`).join('')}</select></label>
        <label class="real-field">Password <input id="lk-p" type="text" value="${escapeHtml(st.form.p)}" autocomplete="off" spellcheck="false" maxlength="24"></label>
        <button type="button" class="cafe-btn" data-act="login">Log in</button>
        ${st.notice ? `<p class="cafe-msg">${escapeHtml(st.notice)}</p>` : ''}</div>`;
    }
    $('#lk-table').innerHTML = kvTable(['Account', 'Fails (last 10 min)', 'Status'], users.map((u) => {
      const a = st.acc[u]; const n = recent(a).length;
      return { cls: locked(a) ? 'locked-row' : '', cells: [`<code>${u}</code>`, `${n} of ${LIMIT}`, locked(a) ? `🔒 Locked until ${hhmm(a.lockedUntil)}` : '<span class="ok-text">Open</span>'] };
    }));
    $('#lk-steps').innerHTML = steps.length ? steps.join('') : logItem('sep', 'Log in to see the server’s steps.');
  }
  $('#lk-page').addEventListener('input', (e) => { if (e.target.id === 'lk-p') st.form.p = e.target.value; });
  $('#lk-page').addEventListener('change', (e) => { if (e.target.id === 'lk-u') { st.form.u = e.target.value; st.form.p = ''; } });
  $('#lk-page').addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]'); if (!t) return; e.preventDefault();
    if (t.dataset.act === 'login') login();
    if (t.dataset.act === 'logout') { log('sep', `${hhmm(st.clock)} · Logged out`); st.user = null; st.page = 'login'; st.notice = ''; render(); }
  });
  $('#lk-page').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'lk-p') login(); });
  $('#lk-wait').addEventListener('click', () => { st.clock += 5; log('sep', `⏩ Five minutes pass. It's now ${hhmm(st.clock)}.`); checkUnlocks(); render(); });
  render();
})();

/* ------------------------------------------------------------------ *
 * 3 · Rate-limit gauge
 * ------------------------------------------------------------------ */
(function rate() {
  const LIMIT = 10; const WINDOW = 60;
  let t = 36000; let times = []; let last = null; let refused = 0;
  const MENU = '<h1>Menu</h1>\n<ul><li>Latte</li><li>Espresso</li><li>Chai</li></ul>';
  const inWindow = () => times.filter((x) => t - x < WINDOW);
  function request() {
    times = inWindow();
    if (times.length >= LIMIT) {
      const wait = times[0] + WINDOW - t;
      const body = 'Too many requests. Please slow down.';
      last = { ok: false, html: httpHtml({ first: resLine('429 Too Many Requests'), headers: [['Retry-After', mark(String(wait))], ['Content-Type', 'text/plain'], ['Content-Length', String(byteLen(body))]], body: escapeHtml(body) }) };
      refused++;
    } else {
      times.push(t);
      last = { ok: true, html: httpHtml({ first: resLine('200 OK'), headers: [['Content-Type', 'text/html'], ['Content-Length', String(byteLen(MENU))]], body: escapeHtml(MENU) }) };
    }
    t += 1;
  }
  function render() {
    times = inWindow();
    $('#rt-clock').textContent = hhmmss(t);
    $('#rt-gauge').innerHTML = Array.from({ length: LIMIT }, (_, i) => `<span class="${i < times.length ? (times.length >= LIMIT ? 'full' : 'on') : ''}"></span>`).join('') + `<b>${times.length} / ${LIMIT}</b>`;
    const drop = times.length ? times[0] + WINDOW - t : 0;
    $('#rt-meta').textContent = times.length
      ? `${times.length} of ${LIMIT} requests used in the last ${WINDOW} seconds. The oldest one drops off in ${drop} s.${refused ? ` Requests refused so far: ${refused}.` : ''}`
      : `No requests in the last ${WINDOW} seconds. The limit is ${LIMIT} per ${WINDOW} seconds for each visitor.`;
    $('#rt-reply').innerHTML = last ? last.html : '<span class="bd">(no request sent yet)</span>';
    $('#rt-reply').classList.toggle('is-429', !!last && !last.ok);
  }
  $('#rt-one').addEventListener('click', () => { t += 2; request(); render(); });
  $('#rt-burst').addEventListener('click', () => { for (let i = 0; i < 5; i++) request(); render(); });
  $('#rt-wait').addEventListener('click', () => { t += 20; render(); });
  render();
})();

/* ------------------------------------------------------------------ *
 * 4 · Proxies and X-Forwarded-For
 * ------------------------------------------------------------------ */
const node = (icon, name, addr, cls = '') => `<div class="px-node ${cls}"><span class="px-icon">${icon}</span><b>${name}</b><code>${addr}</code></div>`;
const arrow = (cls = '') => `<div class="px-arrow ${cls}"><span class="px-pkt"></span></div>`;
(function proxyScene() {
  const steps = [
    { at: -1, cap: 'Maya’s browser, the café’s load balancer, and one of the café’s servers. Each machine has its own address.' },
    { at: 0, cap: 'Maya’s browser sends <b>GET /my-account</b>. It connects to the load balancer, which sees the connection coming from <code>203.0.113.7</code>.' },
    { at: 1, cap: 'The load balancer picks a server and opens its <b>own</b> connection to it. To the server, the connection comes from <code>10.0.0.2</code>: the load balancer.' },
    { at: 1, xff: true, cap: 'So before passing the request on, the load balancer <b>adds a header</b>: <code>X-Forwarded-For: 203.0.113.7</code>, the address it received the request from.' },
    { at: 1, xff: true, done: true, cap: 'The server reads the header and records the visitor as <code>203.0.113.7</code>. Its logs, failed-login tallies and rate limits now see Maya’s real address, not the load balancer’s.' },
  ];
  createScene({
    root: $('#px-chain'), captionEl: $('#px-caption'), controlsEl: $('#px-controls'), interval: 4000,
    steps: steps.map((s) => ({
      caption: s.cap,
      onEnter: () => {
        $('#px-chain').innerHTML = node('💻', 'Maya’s browser', '203.0.113.7', s.at === 0 ? 'lit' : '')
          + arrow(s.at === 0 ? 'go' : '')
          + node('⚖️', 'Load balancer', '10.0.0.2', s.at === 0 || (s.at === 1 && !s.xff) ? 'lit' : s.xff && !s.done ? 'lit' : '')
          + arrow(s.at === 1 ? 'go' : '')
          + node('🖥', 'Café server', '10.0.0.10', s.at === 1 ? 'lit' : '');
        if (s.at < 0) { $('#px-req').innerHTML = '<span class="bd">(no request yet)</span>'; return; }
        const conn = s.at === 0 ? 'Load balancer sees the connection from: <b>203.0.113.7</b>' : `Café server sees the connection from: <b>10.0.0.2</b>${s.done ? '\nVisitor address recorded: <b class="good">203.0.113.7</b> (from X-Forwarded-For)' : ''}`;
        const headers = [['Host', 'cafe.example'], ['Cookie', 'session=…']];
        if (s.xff) headers.push(['X-Forwarded-For', mark('203.0.113.7')]);
        $('#px-req').innerHTML = `<span class="bd">${conn}</span>\n\n${httpHtml({ first: reqLine('GET', '/my-account'), headers })}`;
      },
    })),
  });
})();
(function proxyRoutes() {
  const ROUTES = {
    direct: { label: 'Straight to the server', hops: [['💻', 'Maya’s laptop', '203.0.113.7']], note: 'With no proxy in between, the server sees Maya’s address on the connection itself, and there’s no X-Forwarded-For header.' },
    lb: { label: 'Through the café’s load balancer', hops: [['💻', 'Maya’s laptop', '203.0.113.7'], ['⚖️', 'Load balancer', '10.0.0.2']], note: 'One proxy, one entry in the list: the address the load balancer received the request from.' },
    cdn: { label: 'Through a CDN, then the load balancer', hops: [['💻', 'Maya’s laptop', '203.0.113.7'], ['🌍', 'CDN edge', '192.0.2.10'], ['⚖️', 'Load balancer', '10.0.0.2']], note: 'A CDN (content delivery network) is a worldwide set of proxies that serve pages close to the visitor. Each proxy adds the address it received from, so the list grows left to right. The leftmost entry is where the request started.' },
    office: { label: 'From Leo’s office, through its proxy', hops: [['💻', 'Leo’s laptop', '10.1.4.20'], ['🏢', 'Office proxy', '198.51.100.4'], ['🌍', 'CDN edge', '192.0.2.10'], ['⚖️', 'Load balancer', '10.0.0.2']], note: 'Leo’s office sends all web traffic through its own proxy. Inside the office, Leo’s laptop has a private address (10.1.4.20). Every proxy on the way adds one entry, so the list holds the whole route.' },
  };
  let sel = 'cdn';
  $('#px-routes').innerHTML = Object.entries(ROUTES).map(([k, r]) => `<button type="button" class="chip" data-r="${k}" aria-pressed="${k === sel}">${r.label}</button>`).join('');
  function run() {
    const r = ROUTES[sel]; const rows = []; const xff = [];
    r.hops.forEach((h, i) => {
      if (i === 0) return;
      xff.push(r.hops[i - 1][2]);
      rows.push({ cells: [`${h[0]} ${escapeHtml(h[1])}`, `<code>${r.hops[i - 1][2]}</code>`, `<code>${xff.join(', ')}</code>`] });
    });
    const connFrom = r.hops[r.hops.length - 1][2];
    $('#px-route-chain').innerHTML = [...r.hops.map(([i, n, a], k) => node(i, n, a) + arrow()), node('🖥', 'Café server', '10.0.0.10')].join('');
    $('#px-route-view').innerHTML = (rows.length ? kvTable(['Proxy', 'Received the request from', 'X-Forwarded-For after this proxy'], rows, 'wrap-cells') : '')
      + `<div class="px-seen"><div><span>Connection comes from</span><code>${connFrom}</code></div><div><span>X-Forwarded-For header</span><code>${xff.length ? xff.join(', ') : '(none)'}</code></div></div><p class="result-meta">${escapeHtml(r.note)}</p>`;
  }
  $('#px-routes').addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    sel = b.dataset.r; $('#px-routes').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 5 · Second-factor gallery
 * ------------------------------------------------------------------ */
(function factors() {
  const CARDS = [
    { icon: '🔑', name: 'Password', kind: 'know', arrive: 'You type it from memory.', proves: 'You know a secret.', note: 'This is the first factor. Every option below is a second, different kind of proof added on top.' },
    { icon: '✉️', name: 'Code by email', kind: 'have', arrive: 'The site emails a short code; you copy it back.', proves: 'You can open the email inbox on the account.', note: 'Easy for everyone, but only as safe as the email account itself.' },
    { icon: '💬', name: 'Code by text (SMS)', kind: 'have', arrive: 'The site texts a code to your phone number.', proves: 'You have the phone with that number.', note: 'Common and simple. Phone numbers can sometimes be moved to a new SIM, which is why many sites prefer apps or keys.' },
    { icon: '📱', name: 'Authenticator app', kind: 'have', arrive: 'An app on your phone shows a code that changes every 30 seconds.', proves: 'You have the phone that holds the shared secret.', note: 'Works offline. Section 6 shows how the phone and the site agree on the code.' },
    { icon: '🔔', name: 'Push approval', kind: 'have', arrive: 'Your phone pops up “Is this you logging in?” and you tap Approve.', proves: 'You have the phone signed in to the site’s app.', note: 'Very quick. Only approve a request you just started yourself.' },
    { icon: '🗝', name: 'Security key', kind: 'have', arrive: 'You plug in or tap a small hardware key.', proves: 'You have that physical key.', note: 'The key checks which website is asking, so it only answers the real site.' },
    { icon: '👆', name: 'Fingerprint or face', kind: 'are', arrive: 'Your device checks your fingerprint or face, then answers the site for you.', proves: 'You are the person the device was set up for.', note: 'Your fingerprint never leaves the device. It just unlocks a key stored on it.' },
    { icon: '🧾', name: 'Backup codes', kind: 'have', arrive: 'A printed list of codes you saved when turning on 2FA.', proves: 'You have that saved list.', note: 'For when your phone is lost. Each code works only once.' },
  ];
  const KIND = { know: 'Something you know', have: 'Something you have', are: 'Something you are' };
  let sel = 3;
  $('#fg-cards').innerHTML = CARDS.map((c, i) => `<button type="button" class="fg-card ${c.kind}" data-i="${i}" aria-pressed="${i === sel}"><span class="fg-icon">${c.icon}</span><b>${c.name}</b><small>${KIND[c.kind]}</small></button>`).join('');
  function run() {
    const c = CARDS[sel];
    $('#fg-detail').innerHTML = `<div class="fg-head"><span class="fg-icon">${c.icon}</span><div><b>${c.name}</b><span class="fg-kind ${c.kind}">${KIND[c.kind]}</span></div></div>
      <dl><dt>How it reaches the site</dt><dd>${escapeHtml(c.arrive)}</dd><dt>What it proves</dt><dd>${escapeHtml(c.proves)}</dd><dt>Worth knowing</dt><dd>${escapeHtml(c.note)}</dd></dl>`;
  }
  $('#fg-cards').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    sel = Number(b.dataset.i); $('#fg-cards').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 6 · Authenticator codes (a simplified TOTP: SHA-256 of secret + step)
 * ------------------------------------------------------------------ */
const SECRET = 'JBSWY3DPEHPK3PXP';
const STEP = 30;
const stepOf = (sec) => Math.floor(sec / STEP);
const codeFor = (step, secret = SECRET) => String(parseInt(sha256(`${secret}:${step}`).slice(0, 8), 16) % 1e6).padStart(6, '0');
const spaced = (c) => `${c.slice(0, 3)} ${c.slice(3)}`;
const clockNow = { t: 1796342400 + 36000 + 7 }; // simulated server time in seconds: 4 Dec 2026, 10:00:07 UTC
const tickers = [];
let paused = false;
setInterval(() => { if (!paused) { clockNow.t += 1; tickers.forEach((f) => f()); } }, 1000);

(function authenticator() {
  let drift = 0;
  function side(prefix, sec) {
    const s = stepOf(sec); const left = STEP - (sec % STEP);
    $(`#tp-${prefix}-time`).textContent = `${hhmmss(sec % 86400)}`;
    $(`#tp-${prefix}-code`).textContent = spaced(codeFor(s));
    $(`#tp-${prefix}-bar`).style.width = `${(left / STEP) * 100}%`;
    $(`#tp-${prefix}-bar`).classList.toggle('low', left <= 5);
    $(`#tp-${prefix}-step`).textContent = `Time step ${s} · changes in ${left} s`;
    return s;
  }
  function run() {
    const server = clockNow.t; const phone = server + drift;
    const ss = side('server', server); const ps = side('phone', phone);
    $('#tp-math').innerHTML = `<div><span>Shared secret</span><code>${SECRET}</code></div>
      <div><span>Server's time step</span><code>${server} ÷ 30 → ${ss}</code></div>
      <div><span>Mix and keep 6 digits</span><code>SHA-256("${SECRET}:${ss}") → … → ${spaced(codeFor(ss))}</code></div>`;
    const d = ps - ss;
    let v;
    if (d === 0) v = ['ok', '✓ Same time step, same code. Maya can log in.'];
    else if (Math.abs(d) === 1) v = ['near', `≈ The phone is one step ${d < 0 ? 'behind' : 'ahead'}. Its code differs from the server's current one, but the server also accepts the codes for one step before and after, so Maya's code still works.`];
    else v = ['no', `✗ The phone is ${Math.abs(d)} steps ${d < 0 ? 'behind' : 'ahead'}. Its code is too far from the server's, so it's refused. The fix is to correct the phone's clock.`];
    $('#tp-verdict').className = `tp-verdict ${v[0]}`; $('#tp-verdict').textContent = v[1];
  }
  $('#tp-drift').addEventListener('input', (e) => { drift = Number(e.target.value); $('#tp-drift-val').textContent = `${drift > 0 ? '+' : ''}${drift} s`; run(); });
  $('#tp-pause').addEventListener('click', (e) => { paused = !paused; e.target.textContent = paused ? 'Resume' : 'Pause'; });
  $('#tp-skip').addEventListener('click', () => { clockNow.t += STEP; tickers.forEach((f) => f()); });
  tickers.push(run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 7a · Three stages (animation)
 * ------------------------------------------------------------------ */
const STAGE_LABEL = { out: 'Logged out', half: 'Halfway', in: 'Logged in' };
const machine = (now) => ['out', 'half', 'in'].map((k, i) => `${i ? '<span class="st-arrow">→</span>' : ''}<div class="st-state ${k}${k === now ? ' now' : ''}">${STAGE_LABEL[k]}<small>${k === 'out' ? 'no session' : k === 'half' ? 'password ✓, code ?' : 'password ✓, code ✓'}</small></div>`).join('');
const stageBadge = (k) => `<span class="st-badge ${k}">${STAGE_LABEL[k]}</span>`;
(function stagesScene() {
  const ID = 'k3v9q2m7x8w1';
  const steps = [
    { now: 'out', cookie: null, rec: null, page: '/login', cap: 'Maya opens the login page. She has no session yet, so the server has no record for her.' },
    { now: 'half', cookie: ID, rec: { stage: 'half' }, page: '/login/code', cap: 'Her password is right. The server creates a session record with the stage <b>Halfway</b>, sends the session ID in a cookie, and redirects her to the code page.' },
    { now: 'half', cookie: ID, rec: { stage: 'half', code: true }, page: '/login/code', cap: 'The server emails her a code and notes in the record when it was sent. Her browser holds only the session ID.' },
    { now: 'half', cookie: ID, rec: { stage: 'half', code: true }, page: '/my-account', bounce: true, cap: 'If she opens <b>/my-account</b> now, that page looks up her record, sees <b>Halfway</b>, and sends her back to the code page. Every private page checks the stage.' },
    { now: 'in', cookie: ID, rec: { stage: 'in' }, page: '/my-account', cap: 'She types the right code. The server changes the record’s stage to <b>Logged in</b>. Notice her cookie didn’t change at all: the same ID now points to a finished login.' },
    { now: 'in', cookie: ID, rec: { stage: 'in' }, page: '/my-account', done: true, cap: 'The stage lives only on the server, sealed inside the session record. The browser can’t see or change it; it can only present the ID.' },
  ];
  createScene({
    root: $('#st-machine'), captionEl: $('#st-caption'), controlsEl: $('#st-controls'), interval: 4200,
    steps: steps.map((s) => ({
      caption: s.cap,
      onEnter: () => {
        $('#st-machine').innerHTML = machine(s.now);
        $('#st-browser').innerHTML = `<div class="st-line"><span>Page</span><code>${s.page}${s.bounce ? ' → /login/code' : ''}</code></div><div class="st-line"><span>Cookie</span><code>${s.cookie ? `session=${s.cookie}` : '(none)'}</code></div>`;
        $('#st-record').innerHTML = s.rec
          ? `<div class="st-line"><span>Session ID</span><code>${ID}</code></div><div class="st-line"><span>Username</span><code>maya</code></div><div class="st-line"><span>Stage</span>${stageBadge(s.rec.stage)}</div>${s.rec.code ? '<div class="st-line"><span>Code sent</span><code>10:00 (valid 10 min)</code></div>' : ''}${s.done ? '<div class="st-seal">🔒 Stored on the server only</div>' : ''}`
          : '<div class="tally-empty">No session record.</div>';
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 7b · Two-step login simulator
 * ------------------------------------------------------------------ */
(function twoStep() {
  const MAYA = findMember('maya');
  const MAX_TRIES = 3; const CODE_LIFE = 10;
  const st = { method: 'email', page: 'login', cookie: null, session: null, inbox: [], minute: 600, notice: '', form: { u: '', p: '', c: '' } };
  const steps = [];
  const log = (cls, html) => { steps.push(logItem(cls, html)); if (steps.length > 10) steps.splice(0, steps.length - 10); };
  const randCode = () => String(Math.floor(Math.random() * 1e6)).padStart(6, '0');

  $('#sg-method').innerHTML = [['email', '✉️ Email code'], ['app', '📱 Authenticator app']].map(([k, l]) => `<button type="button" class="chip" data-m="${k}" aria-pressed="${k === st.method}">${l}</button>`).join('');
  $('#sg-method').addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]'); if (!b || b.dataset.m === st.method) return;
    st.method = b.dataset.m; $('#sg-method').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    st.session = null; st.cookie = null; st.page = 'login'; st.notice = ''; st.form = { u: '', p: '', c: '' }; steps.length = 0;
    log('sep', `Second step switched to ${st.method === 'email' ? 'email codes' : 'the authenticator app'}. Start from the login page.`);
    render();
  });

  function sendCode() {
    const code = randCode(); st.session.code = code; st.session.sentAt = st.minute;
    st.inbox.unshift({ at: st.minute, code });
    log('ok', `✉️ Code emailed to maya@mail.example at ${hhmm(st.minute)}.`);
  }
  function login() {
    log('sep', `POST /login for ${escapeHtml(st.form.u || '(blank)')}`);
    const m = findMember(st.form.u);
    if (st.form.u !== 'maya' || !m || st.form.p !== m.password) { log('bad', '✗ Wrong username or password.'); st.notice = 'Invalid username or password.'; render(); return; }
    const id = newId(12);
    st.session = { id, user: 'maya', stage: 'half', tries: 0 }; st.cookie = id;
    log('ok', `✓ Password correct. New session <code>${id}</code>, stage <b>Halfway</b>.`);
    if (st.method === 'email') sendCode();
    log('ok', 'Redirect to /login/code.');
    st.page = 'code'; st.notice = ''; st.form.p = ''; render();
  }
  function verify() {
    const s = st.session; const c = st.form.c.replace(/\s/g, '');
    log('sep', 'POST /login/code');
    let ok = false; let why = '';
    if (st.method === 'email') {
      if (st.minute - s.sentAt >= CODE_LIFE) why = 'expired';
      else ok = c === s.code;
    } else {
      const now = stepOf(clockNow.t);
      ok = [now - 1, now, now + 1].some((x) => codeFor(x) === c);
    }
    if (why === 'expired') { log('bad', '✗ The code has expired.'); st.notice = 'This code has expired. Send a new one.'; render(); return; }
    if (ok) {
      s.stage = 'in'; log('ok', '✓ Code correct. Stage changed to <b>Logged in</b>. Redirect to /my-account.');
      st.page = 'account'; st.notice = ''; st.form.c = ''; render(); return;
    }
    s.tries++;
    if (s.tries >= MAX_TRIES) {
      log('bad', `✗ Wrong code (${s.tries} of ${MAX_TRIES}). Halfway session ended.`);
      st.session = null; st.cookie = null; st.page = 'login'; st.notice = 'Too many wrong codes. Please log in again.'; st.form.c = '';
    } else {
      log('bad', `✗ Wrong code (${s.tries} of ${MAX_TRIES}).`);
      st.notice = 'That code is not right. Check it and try again.';
    }
    render();
  }
  function go(path) {
    log('sep', `GET ${path}`);
    if (path === '/login') { st.page = st.session && st.session.stage === 'half' ? 'code' : st.session ? 'account' : 'login'; if (st.page !== 'login') log('ok', `Session found, stage ${STAGE_LABEL[st.session.stage]}. Sent to ${st.page === 'code' ? '/login/code' : '/my-account'}.`); }
    if (path === '/my-account') {
      if (!st.session) { log('bad', 'No session. Redirect to /login.'); st.page = 'login'; } else if (st.session.stage === 'half') { log('bad', 'Session stage is Halfway. Redirect to /login/code.'); st.page = 'code'; } else { log('ok', 'Session stage is Logged in. 200 OK, account page.'); st.page = 'account'; }
    }
    st.notice = ''; render();
  }
  function render() {
    const path = st.page === 'login' ? '/login' : st.page === 'code' ? '/login/code' : '/my-account';
    $('#sg-url').textContent = `https://cafe.example${path}`;
    const nav = `<div class="cafe-nav"><a href="#" data-go="/login">Log in</a><a href="#" data-go="/my-account">My account</a>${st.session ? '<a href="#" data-act="logout">Log out</a>' : ''}</div>`;
    const notice = st.notice ? `<p class="cafe-msg">${escapeHtml(st.notice)}</p>` : '';
    if (st.page === 'login') {
      $('#sg-page').innerHTML = `${nav}<div class="cafe-page"><h5>☕ Member login</h5>
        <label class="real-field">Username <input id="sg-u" value="${escapeHtml(st.form.u)}" autocomplete="off" spellcheck="false" maxlength="20"></label>
        <label class="real-field">Password <input id="sg-p" type="password" value="${escapeHtml(st.form.p)}" autocomplete="off" maxlength="24"></label>
        <button type="button" class="cafe-btn" data-act="login">Log in</button>
        <p class="sg-hint">Practice card: <code>maya</code> / <code>${escapeHtml(MAYA.password)}</code> <a href="#" data-act="fill">fill in</a></p>${notice}</div>`;
    } else if (st.page === 'code') {
      $('#sg-page').innerHTML = `${nav}<div class="cafe-page"><h5>🔢 Enter your code</h5>
        <p class="sg-hint">${st.method === 'email' ? 'We emailed a 6-digit code to m***@mail.example.' : 'Open your authenticator app and type the 6-digit code.'}</p>
        <label class="real-field">Code <input id="sg-c" value="${escapeHtml(st.form.c)}" inputmode="numeric" autocomplete="off" maxlength="7"></label>
        <button type="button" class="cafe-btn" data-act="verify">Verify</button>
        ${st.method === 'email' ? '<button type="button" class="cafe-btn alt" data-act="resend">Send a new code</button>' : ''}${notice}</div>`;
    } else {
      $('#sg-page').innerHTML = `${nav}<div class="cafe-page"><h5>Hi Maya 👋</h5><p>Your loyalty card:</p><div class="stamps">${Array.from({ length: 10 }, (_, i) => `<span class="${i < MAYA.stamps ? 'on' : ''}">☕</span>`).join('')}</div></div>`;
    }
    const s = st.session;
    $('#sg-session').innerHTML = `<div class="st-line"><span>Browser cookie</span><code>${st.cookie ? `session=${st.cookie}` : '(none)'}</code></div>`
      + (s ? `<div class="server-box sg-rec"><div class="st-line"><span>Session ID</span><code>${s.id}</code></div><div class="st-line"><span>Username</span><code>${s.user}</code></div><div class="st-line"><span>Stage</span>${stageBadge(s.stage)}</div>${s.stage === 'half' ? `<div class="st-line"><span>Wrong codes</span><code>${s.tries} of ${MAX_TRIES}</code></div>` : ''}${st.method === 'email' && s.stage === 'half' ? `<div class="st-line"><span>Code sent</span><code>${hhmm(s.sentAt)} (valid ${CODE_LIFE} min)</code></div>` : ''}</div>` : '<div class="tally-empty">No session record.</div>');
    $('#sg-steps').innerHTML = steps.length ? steps.join('') : logItem('sep', 'Log in as Maya to see the server’s steps.');
    renderSide();
  }
  function renderSide() {
    $('#sg-side-label').textContent = st.method === 'email' ? 'Maya’s inbox' : 'Maya’s authenticator app';
    if (st.method === 'email') {
      $('#sg-side').innerHTML = (st.inbox.length ? st.inbox.slice(0, 4).map((m, i) => `<div class="mail${i === 0 ? ' newest' : ''}"><div class="mail-head"><b>Bean Counter Café</b><span>${hhmm(m.at)}</span></div><div>Your login code is <button type="button" class="code-btn" data-code="${m.code}">${m.code}</button>. It expires in ${CODE_LIFE} minutes.</div></div>`).join('') : '<div class="tally-empty">No emails yet.</div>')
        + `<div class="control-row" style="margin:.5rem 0 0"><span>Café clock: <b class="clock">${hhmm(st.minute)}</b></span><button type="button" data-act="wait">Wait 5 minutes ⏩</button></div>`;
    } else {
      const sec = clockNow.t; const left = STEP - (sec % STEP); const code = codeFor(stepOf(sec));
      $('#sg-side').innerHTML = `<div class="device sg-phone"><div class="device-head">📱 Bean Counter Café · maya</div><button type="button" class="code-btn big" data-code="${code}">${spaced(code)}</button><div class="tp-bar"><div style="width:${(left / STEP) * 100}%" class="${left <= 5 ? 'low' : ''}"></div></div><small>New code in ${left} s · tap the code to copy it into the form</small></div>`;
    }
  }
  tickers.push(() => { if (st.method === 'app') renderSide(); });
  $('#sg-side').addEventListener('click', (e) => {
    const c = e.target.closest('[data-code]');
    if (c) { st.form.c = c.dataset.code; const inp = $('#sg-c'); if (inp) inp.value = c.dataset.code; return; }
    if (e.target.closest('[data-act=wait]')) { st.minute += 5; log('sep', `⏩ Five minutes pass. It's now ${hhmm(st.minute)}.`); render(); }
  });
  $('#sg-page').addEventListener('input', (e) => { const k = { 'sg-u': 'u', 'sg-p': 'p', 'sg-c': 'c' }[e.target.id]; if (k) st.form[k] = e.target.value; });
  $('#sg-page').addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; if (e.target.id === 'sg-p') login(); if (e.target.id === 'sg-c') verify(); });
  $('#sg-page').addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const t = e.target.closest('[data-act]'); if (!t) return; e.preventDefault();
    const a = t.dataset.act;
    if (a === 'fill') { st.form.u = 'maya'; st.form.p = MAYA.password; render(); }
    if (a === 'login') login();
    if (a === 'verify') verify();
    if (a === 'resend') { log('sep', 'POST /login/code/resend'); sendCode(); st.notice = ''; render(); }
    if (a === 'logout') { log('sep', 'GET /logout'); log('ok', 'Session record deleted.'); st.session = null; st.cookie = null; st.page = 'login'; st.notice = ''; render(); }
  });
  render();
})();

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'Maya’s account is locked for 10 minutes. Two minutes later she types her <em>correct</em> password. What happens?',
    options: [
      { text: 'The login is refused until the lock period ends', correct: true, feedback: 'A lock pauses the whole account. The server refuses before it even checks the password.' },
      { text: 'She gets in, because the password is right', correct: false, feedback: 'While the account is locked, even the right password is turned away.' },
      { text: 'The lock is lifted straight away', correct: false, feedback: 'At the café, only the timer lifts the lock.' },
      { text: 'Her password is changed for her', correct: false, feedback: 'A lockout doesn’t touch the password. It just pauses logins for a while.' },
    ],
  },
  {
    prompt: 'A reply comes back as <code>429 Too Many Requests</code> with <code>Retry-After: 40</code>. What is the site saying?',
    options: [
      { text: 'You’ve sent too many requests recently; wait 40 seconds', correct: true, feedback: 'A rate limit was reached. Retry-After says how long until requests are accepted again.' },
      { text: 'The password was wrong 40 times', correct: false, feedback: '429 is about how many requests, not about passwords.' },
      { text: 'The page will be ready in 40 milliseconds', correct: false, feedback: 'Retry-After is in seconds, and it means “please wait”, not “almost ready”.' },
      { text: 'The server has crashed', correct: false, feedback: 'Server failures are 5xx codes. 4xx codes are about the request.' },
    ],
  },
  {
    prompt: 'The café’s server sits behind a load balancer. Why does it read <code>X-Forwarded-For</code>?',
    options: [
      { text: 'To learn the visitor’s address, because every connection comes from the load balancer', correct: true, feedback: 'The load balancer writes the address it received the request from into this header.' },
      { text: 'To find out which page the visitor came from', correct: false, feedback: 'That’s a different header (Referer). X-Forwarded-For carries addresses.' },
      { text: 'To check the visitor’s password', correct: false, feedback: 'It has nothing to do with passwords. It’s about network addresses.' },
      { text: 'To decide which server to send the request to', correct: false, feedback: 'The load balancer decides that. The header tells the server who the visitor was.' },
    ],
  },
  {
    prompt: 'Maya’s authenticator app is offline, yet its code matches the website’s. How?',
    options: [
      { text: 'Both sides use the same shared secret and the same clock time', correct: true, feedback: 'Same secret plus same 30-second time step gives the same 6 digits, with no messages needed.' },
      { text: 'The website sent the code to the app earlier', correct: false, feedback: 'Nothing is sent. Each side works the code out for itself.' },
      { text: 'The code is the same every time', correct: false, feedback: 'It changes every 30 seconds, because the time step changes.' },
      { text: 'The app guesses and the site accepts any 6 digits', correct: false, feedback: 'Only the code for the current time step (or one either side) is accepted.' },
    ],
  },
  {
    prompt: 'Maya has typed her password but not yet her code. Where is the fact that she’s <em>halfway</em> kept?',
    options: [
      { text: 'In her session record on the server', correct: true, feedback: 'The server notes the stage next to her username. Her browser only holds the session ID.' },
      { text: 'In a cookie that says <code>stage=halfway</code>', correct: false, feedback: 'At the café the browser holds only the session ID. The stage is kept on the server.' },
      { text: 'Nowhere: she has to type the password again with the code', correct: false, feedback: 'The server remembers the password step in the session record, so the code page only asks for the code.' },
      { text: 'In the email with the code', correct: false, feedback: 'The email only carries the code. The stage is kept in the session record.' },
    ],
  },
], { pick: 2 });

initPageChrome();
