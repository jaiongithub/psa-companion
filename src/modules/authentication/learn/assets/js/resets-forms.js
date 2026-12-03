// Module 6 · Resets and protected forms: page wiring.
import { findMember, escapeHtml, mark, byteLen, httpHtml, reqLine, resLine, kvTable, idMaker, formEncode } from './cafe.js';
import { sha256 } from './hash.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const newId = idMaker(606);
const hhmm = (min) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const logItem = (cls, html) => `<li class="${cls}">${html}</li>`;
const short = (s, n = 10) => (s.length > n ? `${s.slice(0, n)}…` : s);

/* ------------------------------------------------------------------ *
 * 1 · Five steps to a new password
 * ------------------------------------------------------------------ */
(function resetFlow() {
  const TOKEN = 'q8f3k1z7m2x9v4c6p0wd';
  const STAGES = [['🙋', 'Ask'], ['🎟', 'Token'], ['✉️', 'Email'], ['🔗', 'Open link'], ['🔑', 'New password']];
  const tokenRow = (used) => kvTable(['Token', 'Account', 'Expires', 'Used?'], [{ cls: 'fresh-row', cells: [`<code>${short(TOKEN, 12)}</code>`, '<code>maya</code>', '10:30', used ? '<b class="warn-text">yes</b>' : 'no'] }]);
  const steps = [
    { at: -1, cap: 'Maya can’t remember her password. Five steps will get her a new one.', detail: '' },
    { at: 0, cap: '<b>Ask:</b> on the “Forgot password?” page she types her username and presses Send.', detail: `<pre class="http">${httpHtml({ first: reqLine('POST', '/forgot-password'), headers: [['Host', 'cafe.example']], body: 'username=maya' })}</pre>` },
    { at: 1, cap: '<b>Token:</b> the server makes a long random token, and writes it in its token table with Maya’s account, an expiry time 30 minutes away, and “not used yet”.', detail: tokenRow(false) },
    { at: 2, cap: '<b>Email:</b> it emails Maya a link with the token inside. Only someone who can open her inbox sees it.', detail: `<div class="mail"><div class="mail-head"><b>To: maya@mail.example</b><span>10:00</span></div>Reset your password: <code class="link">https://cafe.example/reset?token=${mark(TOKEN)}</code></div>` },
    { at: 3, cap: '<b>Open link:</b> Maya clicks it. The browser sends the token back to the café, which finds it in the table: still valid, and it belongs to <b>maya</b>.', detail: `<pre class="http">${httpHtml({ first: reqLine('GET', `/reset?token=${TOKEN}`), headers: [['Host', 'cafe.example']] })}</pre>${tokenRow(false)}` },
    { at: 4, cap: '<b>New password:</b> she types a new password twice. The server saves its hash for <b>maya</b> and marks the token as used, so the link can’t work again.', detail: tokenRow(true) },
  ];
  createScene({
    root: $('#rf-flow'), captionEl: $('#rf-caption'), controlsEl: $('#rf-controls'), interval: 4200,
    steps: steps.map((s) => ({
      caption: s.cap,
      onEnter: () => {
        $('#rf-flow').innerHTML = STAGES.map(([i, n], k) => `<div class="rf-stage${k < s.at ? ' done' : ''}${k === s.at ? ' now' : ''}"><span>${i}</span><b>${k + 1}. ${n}</b></div>`).join('');
        $('#rf-detail').innerHTML = s.detail || '<div class="tally-empty">Press Play to follow the reset.</div>';
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 2 · Inbox and token table
 * ------------------------------------------------------------------ */
(function tokens() {
  const LIFE = 30;
  const users = ['maya', 'leo'];
  const st = { clock: 600, page: 'forgot', form: { u: 'maya', p1: '', p2: '' }, token: null, notice: '', okMsg: '', tokens: [], mail: [], pw: { maya: findMember('maya').password, leo: findMember('leo').password } };
  const steps = [];
  const log = (cls, html) => { steps.push(logItem(cls, html)); if (steps.length > 9) steps.splice(0, steps.length - 9); };
  const statusOf = (t) => (t.used ? 'used' : st.clock >= t.expires ? 'expired' : 'valid');
  const lookup = (tok) => {
    const t = st.tokens.find((x) => x.token === tok);
    if (!t) { log('bad', '✗ Token not in the table.'); return null; }
    const s = statusOf(t);
    if (s !== 'valid') { log('bad', `✗ Token found for <b>${t.user}</b>, but it ${s === 'used' ? 'has already been used' : `expired at ${hhmm(t.expires)}`}.`); return null; }
    log('ok', `✓ Token found: account <b>${t.user}</b>, valid until ${hhmm(t.expires)}.`);
    return t;
  };
  function request() {
    const u = st.form.u;
    log('sep', `${hhmm(st.clock)} · POST /forgot-password (username=${u})`);
    const t = { token: newId(20), user: u, expires: st.clock + LIFE, used: false };
    st.tokens.unshift(t);
    log('ok', `🎟 New token for <b>${u}</b>, expires ${hhmm(t.expires)}.`);
    st.mail.unshift({ to: findMember(u).email, at: st.clock, token: t.token });
    log('ok', `✉️ Link emailed to ${findMember(u).email}.`);
    st.page = 'sent'; render();
  }
  function open(tok) {
    log('sep', `${hhmm(st.clock)} · GET /reset?token=${short(tok)}`);
    st.token = tok; st.notice = ''; st.form.p1 = ''; st.form.p2 = '';
    st.page = lookup(tok) ? 'reset' : 'bad'; render();
  }
  function submit() {
    log('sep', `${hhmm(st.clock)} · POST /reset (token=${short(st.token)})`);
    const t = lookup(st.token);
    if (!t) { st.page = 'bad'; render(); return; }
    if (st.form.p1.length < 8) { log('bad', '✗ New password shorter than 8 characters.'); st.notice = 'Please choose a password of at least 8 characters.'; render(); return; }
    if (st.form.p1 !== st.form.p2) { log('bad', '✗ The two new passwords differ.'); st.notice = 'The two passwords don’t match.'; render(); return; }
    st.pw[t.user] = st.form.p1; t.used = true;
    log('ok', `✓ New password saved for <b>${t.user}</b> (as a hash). Token marked as used.`);
    st.page = 'done'; render();
  }
  function render() {
    const tShort = st.token ? short(st.token) : '';
    $('#tk-url').textContent = `https://cafe.example${{ forgot: '/forgot-password', sent: '/forgot-password', reset: `/reset?token=${tShort}`, bad: `/reset?token=${tShort}`, done: '/reset' }[st.page]}`;
    const notice = st.notice ? `<p class="cafe-msg">${escapeHtml(st.notice)}</p>` : '';
    const back = '<p class="sg-hint"><a href="#" data-act="again">← Forgot password page</a></p>';
    const pages = {
      forgot: `<div class="cafe-page"><h5>🔑 Forgot your password?</h5><p class="sg-hint">Type your username and we'll email you a link.</p>
        <label class="real-field">Username <select id="tk-u">${users.map((u) => `<option${u === st.form.u ? ' selected' : ''}>${u}</option>`).join('')}</select></label>
        <button type="button" class="cafe-btn" data-act="send">Send reset link</button></div>`,
      sent: `<div class="cafe-page"><h5>📬 Check your email</h5><p>If an account exists for that name, we've sent a reset link. It works once, for ${LIFE} minutes.</p>${back}</div>`,
      reset: `<div class="cafe-page"><h5>🔑 Choose a new password</h5>
        <label class="real-field">New password <input id="tk-p1" value="${escapeHtml(st.form.p1)}" autocomplete="off" spellcheck="false" maxlength="24"></label>
        <label class="real-field">Type it again <input id="tk-p2" value="${escapeHtml(st.form.p2)}" autocomplete="off" spellcheck="false" maxlength="24"></label>
        <button type="button" class="cafe-btn" data-act="save">Save password</button>${notice}</div>`,
      bad: `<div class="cafe-page"><h5>⚠️ Link not valid</h5><p class="cafe-msg">This reset link is invalid, has expired or has already been used. Please ask for a new one.</p>${back}</div>`,
      done: `<div class="cafe-page"><h5>✅ Password changed</h5><p>You can now log in with your new password.</p>${back}</div>`,
    };
    $('#tk-page').innerHTML = pages[st.page];
    $('#tk-clock').textContent = hhmm(st.clock);
    $('#tk-inbox').innerHTML = st.mail.length ? st.mail.slice(0, 4).map((m, i) => `<div class="mail${i === 0 ? ' newest' : ''}"><div class="mail-head"><b>To: ${m.to}</b><span>${hhmm(m.at)}</span></div>Reset your Bean Counter Café password: <button type="button" class="link-btn" data-tok="${m.token}">cafe.example/reset?token=${short(m.token)}</button></div>`).join('') : '<div class="tally-empty">No emails yet.</div>';
    $('#tk-table').innerHTML = kvTable(['Token', 'Account', 'Expires', 'Status'], st.tokens.slice(0, 5).map((t) => {
      const s = statusOf(t);
      return { cls: s === 'valid' ? '' : 'dead-row', cells: [`<code>${short(t.token)}</code>`, `<code>${t.user}</code>`, hhmm(t.expires), s === 'valid' ? '<span class="ok-text">valid</span>' : s === 'used' ? 'used' : 'expired'] };
    }));
    $('#tk-steps').innerHTML = steps.length ? steps.join('') : logItem('sep', 'Ask for a reset link to see the server’s steps.');
  }
  $('#tk-page').addEventListener('change', (e) => { if (e.target.id === 'tk-u') st.form.u = e.target.value; });
  $('#tk-page').addEventListener('input', (e) => { if (e.target.id === 'tk-p1') st.form.p1 = e.target.value; if (e.target.id === 'tk-p2') st.form.p2 = e.target.value; });
  $('#tk-page').addEventListener('click', (e) => {
    const t = e.target.closest('[data-act]'); if (!t) return; e.preventDefault();
    if (t.dataset.act === 'send') request();
    if (t.dataset.act === 'save') submit();
    if (t.dataset.act === 'again') { st.page = 'forgot'; st.token = null; render(); }
  });
  $('#tk-inbox').addEventListener('click', (e) => { const b = e.target.closest('[data-tok]'); if (b) open(b.dataset.tok); });
  $('#tk-wait').addEventListener('click', () => { st.clock += 15; log('sep', `⏩ Fifteen minutes pass. It's now ${hhmm(st.clock)}.`); render(); });
  render();
})();

/* ------------------------------------------------------------------ *
 * 3 · Filling in the email
 * ------------------------------------------------------------------ */
(function linkScene() {
  const TOKEN = 'q8f3k1z7m2x9v4c6p0wd';
  const TPL = ['Hi {{name}},', '', 'Someone asked to reset your Bean Counter Café password.', 'Choose a new one here (the link works once, for 30 minutes):', '', 'https://{{host}}/reset?token={{token}}', '', 'If this wasn’t you, ignore this email.'].join('\n');
  const req = (hiHost) => httpHtml({ first: reqLine('POST', '/forgot-password'), headers: [['Host', hiHost ? mark('cafe.example') : 'cafe.example'], ['Content-Type', 'application/x-www-form-urlencoded']], body: 'username=maya' });
  const fillTpl = (done, now) => {
    let h = escapeHtml(TPL);
    const val = { name: 'Maya', host: 'cafe.example', token: TOKEN };
    for (const k of ['name', 'host', 'token']) {
      const gap = `{{${k}}}`;
      h = h.replace(gap, done.includes(k) ? `<span class="gap filled${k === now ? ' now' : ''}">${val[k]}</span>` : `<span class="gap">${gap}</span>`);
    }
    return h;
  };
  const src = (on) => [['name', '👤 Account record', 'name: Maya'], ['host', '📨 Request header', 'Host: cafe.example'], ['token', '🎟 Token table', `token: ${short(TOKEN, 12)}`]]
    .map(([k, t, v]) => `<div class="ln-src${on.includes(k) ? ' on' : ''}"><span>${t}</span><code>${v}</code></div>`).join('');
  const steps = [
    { done: [], now: '', host: false, cap: 'Maya asks for a reset. On the left is her request; on the right, the café’s email template with three gaps.' },
    { done: ['name'], now: 'name', host: false, cap: '<b>{{name}}</b> comes from Maya’s account record: “Maya”.' },
    { done: ['name', 'host'], now: 'host', host: true, cap: '<b>{{host}}</b> comes from the request’s <code>Host</code> header: the site name Maya’s browser asked for.' },
    { done: ['name', 'host', 'token'], now: 'token', host: true, cap: '<b>{{token}}</b> is the new random token from the token table.' },
    { done: ['name', 'host', 'token'], now: '', host: false, cap: 'The finished email goes to <b>maya@mail.example</b>. Its link points to <code>https://cafe.example/</code> because that’s the site her browser asked for.' },
  ];
  createScene({
    root: $('#ln-tpl'), captionEl: $('#ln-caption'), controlsEl: $('#ln-controls'), interval: 4000,
    steps: steps.map((s) => ({
      caption: s.cap,
      onEnter: () => { $('#ln-req').innerHTML = req(s.host); $('#ln-tpl').innerHTML = fillTpl(s.done, s.now); $('#ln-sources').innerHTML = src(s.done); },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 4 · Change-password form
 * ------------------------------------------------------------------ */
(function changePassword() {
  const SALT = 'f41c9e';
  const st = { pw: findMember('maya').password, cur: '', n1: '', n2: '', result: null, msg: '' };
  const CHECKS = [
    ['Logged in? (session belongs to maya)', () => true],
    ['Current password is right', () => st.cur === st.pw],
    ['New password typed the same twice', () => st.n1 === st.n2],
    ['New password is at least 8 characters', () => st.n1.length >= 8],
    ['New password differs from the current one', () => st.n1 !== st.pw],
  ];
  const MSG = ['', 'Your current password is incorrect.', 'The new passwords don’t match.', 'Please choose at least 8 characters.', 'Your new password must be different.'];
  function submit() {
    let fail = -1;
    for (let i = 0; i < CHECKS.length; i++) if (!CHECKS[i][1]()) { fail = i; break; }
    st.result = fail;
    if (fail === -1) { st.pw = st.n1; st.msg = ''; st.cur = ''; st.n1 = ''; st.n2 = ''; } else st.msg = MSG[fail];
    render();
  }
  function render() {
    $('#ch-page').innerHTML = `<div class="cafe-nav"><a href="#" onclick="return false">My account</a><span>Signed in as maya</span></div><div class="cafe-page"><h5>🔑 Change your password</h5>
      <label class="real-field">Current password <input id="ch-cur" value="${escapeHtml(st.cur)}" autocomplete="off" spellcheck="false" maxlength="24"></label>
      <label class="real-field">New password <input id="ch-n1" value="${escapeHtml(st.n1)}" autocomplete="off" spellcheck="false" maxlength="24"></label>
      <label class="real-field">New password again <input id="ch-n2" value="${escapeHtml(st.n2)}" autocomplete="off" spellcheck="false" maxlength="24"></label>
      <button type="button" class="cafe-btn" data-act="save">Change password</button>
      ${st.result === -1 ? '<p class="cafe-msg ok">✓ Password changed.</p>' : st.msg ? `<p class="cafe-msg">${escapeHtml(st.msg)}</p>` : ''}</div>`;
    $('#ch-card').innerHTML = `<p style="margin:.3rem 0">maya's current password: <code>${escapeHtml(st.pw)}</code> <a href="#" data-act="fillcur">fill in</a></p>`;
    $('#ch-checks').innerHTML = CHECKS.map(([label], i) => {
      let cls = 'idle'; let icon = '○';
      if (st.result !== null) {
        if (st.result === -1 || i < st.result) { cls = 'pass'; icon = '✓'; } else if (i === st.result) { cls = 'fail'; icon = '✗'; } else { cls = 'skip'; icon = '–'; }
      }
      return `<li class="${cls}"><span>${icon}</span>${escapeHtml(label)}${cls === 'skip' ? ' <small>(not checked: the server stopped earlier)</small>' : ''}</li>`;
    }).join('') + (st.result === -1 ? '<li class="pass"><span>💾</span>New hash saved. The old password no longer works.</li>' : '');
    $('#ch-stored').innerHTML = `<div class="st-line"><span>Salt</span><code>${SALT}</code></div><div class="st-line"><span>Hash (SHA-256)</span><code>${sha256(SALT + st.pw).slice(0, 24)}…</code></div>`;
  }
  $('#ch-page').addEventListener('input', (e) => { const k = { 'ch-cur': 'cur', 'ch-n1': 'n1', 'ch-n2': 'n2' }[e.target.id]; if (k) st[k] = e.target.value; });
  $('#ch-page').addEventListener('click', (e) => { if (e.target.closest('[data-act=save]')) submit(); });
  $('#ch-page').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) submit(); });
  $('#ch-card').addEventListener('click', (e) => { if (e.target.closest('[data-act=fillcur]')) { e.preventDefault(); st.cur = st.pw; render(); } });
  render();
})();

/* ------------------------------------------------------------------ *
 * 5 · Hidden fields
 * ------------------------------------------------------------------ */
(function hiddenFields() {
  const HIDDEN = [['return_to', '/my-account'], ['form_version', '3'], ['csrf', 'r7Gk2pX9wQ4m']];
  const st = { monthly: true, freq: 'monthly', sent: false };
  function render() {
    const reveal = $('#hf-reveal').checked;
    $('#hf-page').innerHTML = `<div class="cafe-page"><h5>📰 Newsletter</h5>
      <label class="real-field" style="justify-content:flex-start"><input type="checkbox" id="hf-monthly" ${st.monthly ? 'checked' : ''} style="flex:none;max-width:none;min-height:0"> Email me the new menu</label>
      <label class="real-field">How often <select id="hf-freq">${['weekly', 'monthly'].map((f) => `<option${f === st.freq ? ' selected' : ''}>${f}</option>`).join('')}</select></label>
      ${reveal ? HIDDEN.map(([n, v]) => `<div class="hf-ghost">👁 hidden · <code>${n}</code> = <code>${v}</code></div>`).join('') : ''}
      <button type="button" class="cafe-btn" data-act="save">Save</button>${st.sent ? '<p class="cafe-msg ok">✓ Saved.</p>' : ''}</div>`;
    const src = [
      '<form method="post" action="/my-account/newsletter">',
      `  <input type="checkbox" name="monthly"${st.monthly ? ' checked' : ''}> Email me the new menu`,
      '  <select name="frequency">…</select>',
      ...HIDDEN.map(([n, v]) => `@@<input type="hidden" name="${n}" value="${v}">`),
      '  <button>Save</button>',
      '</form>',
    ];
    $('#hf-source').innerHTML = src.map((l) => (l.startsWith('@@') ? `  <span class="hl-hidden">${escapeHtml(l.slice(2))}</span>` : escapeHtml(l))).join('\n');
    const fields = [...(st.monthly ? [['monthly', 'on']] : []), ['frequency', st.freq], ...HIDDEN];
    const body = fields.map(([n, v]) => `${n}=${formEncode(v)}`).join('&');
    const bodyHtml = fields.map(([n, v]) => { const pair = `${escapeHtml(n)}=${escapeHtml(formEncode(v))}`; return HIDDEN.some((h) => h[0] === n) ? `<span class="hl-hidden">${pair}</span>` : pair; }).join('&amp;');
    $('#hf-body').innerHTML = st.sent
      ? httpHtml({ first: reqLine('POST', '/my-account/newsletter'), headers: [['Host', 'cafe.example'], ['Content-Type', 'application/x-www-form-urlencoded'], ['Content-Length', String(byteLen(body))]], body: bodyHtml })
      : '<span class="bd">(press Save on the page to send the form)</span>';
  }
  $('#hf-reveal').addEventListener('change', render);
  $('#hf-page').addEventListener('change', (e) => { if (e.target.id === 'hf-monthly') st.monthly = e.target.checked; if (e.target.id === 'hf-freq') st.freq = e.target.value; st.sent = false; render(); });
  $('#hf-page').addEventListener('click', (e) => { if (e.target.closest('[data-act=save]')) { st.sent = true; render(); } });
  render();
})();

/* ------------------------------------------------------------------ *
 * 6a · One token, three places
 * ------------------------------------------------------------------ */
(function csrfScene() {
  const TOK = 'r7Gk2pX9wQ4m';
  const box = (title, html, cls = '') => `<div class="cs-box ${cls}"><div class="device-head">${title}</div>${html}</div>`;
  const tok = (on) => `<code class="${on ? 'tok-on' : ''}">${TOK}</code>`;
  const steps = [
    { rec: true, form: false, req: false, cmp: null, cap: 'When Maya logs in, the café makes a random anti-forgery token and keeps it in her session record, next to her username.' },
    { rec: true, form: true, req: false, cmp: null, cap: 'When she opens the settings page, the server writes the <b>same</b> token into a hidden field of the form.' },
    { rec: true, form: true, req: true, cmp: null, cap: 'She presses Save. The form, hidden token included, travels to the café in the request body, with her session cookie.' },
    { rec: true, form: true, req: true, cmp: true, cap: 'The server finds her session, then <b>compares</b> the token in the form with the one in the record. They match, so the change is accepted.' },
    { rec: true, form: false, req: true, cmp: false, cap: 'A request without the right token (say, one another website made her browser send) has a cookie but no matching token. It’s refused with <code>403 Forbidden</code>.' },
  ];
  createScene({
    root: $('#cs-grid'), captionEl: $('#cs-caption'), controlsEl: $('#cs-controls'), interval: 4200,
    steps: steps.map((s) => ({
      caption: s.cap,
      onEnter: () => {
        const formBody = s.cmp === false ? 'email_me=on' : `email_me=on&amp;csrf=${s.req ? `<mark>${TOK}</mark>` : TOK}`;
        $('#cs-grid').innerHTML = box('🗄 Session record', `<div class="st-line"><span>Username</span><code>maya</code></div><div class="st-line"><span>CSRF token</span>${tok(s.cmp !== null)}</div>`)
          + box('📄 Form on the page', s.form ? `<pre class="http">&lt;input type="hidden"\n  name="csrf"\n  value="${TOK}"&gt;</pre>` : `<div class="tally-empty">${s.cmp === false ? '(no café form involved)' : '(not loaded yet)'}</div>`)
          + box('📨 Request', s.req ? `<pre class="http">${httpHtml({ first: reqLine('POST', '/settings'), headers: [['Cookie', 'session=…']], body: formBody })}</pre>` : '<div class="tally-empty">(not sent)</div>')
          + (s.cmp === null ? '' : `<div class="cs-verdict ${s.cmp ? 'ok' : 'no'}">${s.cmp ? '✓ Tokens match → 302, change saved' : '✗ Token missing → 403 Forbidden'}</div>`);
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 6b · Fresh form or stale form?
 * ------------------------------------------------------------------ */
(function csrfSim() {
  const st = { session: { id: newId(10), token: newId(12) }, form: null, reply: null };
  const steps = [];
  const log = (cls, html) => { steps.push(logItem(cls, html)); if (steps.length > 8) steps.splice(0, steps.length - 8); };
  function render() {
    const f = st.form; const s = st.session;
    const match = f ? f === s.token : null;
    $('#cs-compare').innerHTML = `<div class="cs-tok"><span>Token in the session record</span><code>${s.token}</code></div>
      <div class="cs-eq ${match === null ? '' : match ? 'ok' : 'no'}">${match === null ? '?' : match ? '=' : '≠'}</div>
      <div class="cs-tok"><span>Token in the form on the page</span><code>${f || '(page not loaded)'}</code></div>`;
    $('#cs-reply').innerHTML = st.reply || '<span class="bd">(nothing sent yet)</span>';
    $('#cs-steps').innerHTML = steps.length ? steps.join('') : logItem('sep', 'Load the settings page to begin.');
  }
  $('#cs-load').addEventListener('click', () => {
    log('sep', 'GET /settings'); st.form = st.session.token;
    log('ok', `Page sent with hidden field csrf=${st.form}.`);
    st.reply = httpHtml({ first: resLine('200 OK'), headers: [['Content-Type', 'text/html']], body: escapeHtml(`<form method="post" action="/settings">\n  <input type="hidden" name="csrf" value="${st.form}">\n  …\n</form>`) });
    render();
  });
  $('#cs-submit').addEventListener('click', () => {
    if (!st.form) { log('bad', 'There’s no form on the screen yet. Load the settings page first.'); render(); return; }
    log('sep', `POST /settings (csrf=${st.form})`);
    if (st.form === st.session.token) {
      log('ok', '✓ Form token matches the session’s. Settings saved.');
      st.reply = httpHtml({ first: resLine('302 Found'), headers: [['Location', '/settings?saved=1']] });
    } else {
      log('bad', '✗ Form token doesn’t match this session’s token. Refused.');
      const body = 'This form has expired. Please reload the page and try again.';
      st.reply = httpHtml({ first: resLine('403 Forbidden'), headers: [['Content-Type', 'text/plain'], ['Content-Length', String(byteLen(body))]], body: escapeHtml(body) });
    }
    render();
  });
  $('#cs-relog').addEventListener('click', () => {
    st.session = { id: newId(10), token: newId(12) };
    log('sep', 'Logged out, then logged in again');
    log('ok', `New session with a new token: ${st.session.token}. The page on screen still holds the old one.`);
    render();
  });
  render();
})();

/* ------------------------------------------------------------------ *
 * 7 · Changing an email address (sequence diagram)
 * ------------------------------------------------------------------ */
(function sequence() {
  const TOK = 'b5Hq8nZ2rT6y';
  const MSGS = [
    { dir: 'req', text: 'GET /my-account/change-email', gives: '' },
    { dir: 'res', text: '200 OK · form with hidden csrf=' + TOK, gives: 'the form and its token' },
    { dir: 'req', text: `POST /my-account/change-email · email=maya%40new.example&csrf=${TOK}`, gives: '' },
    { dir: 'res', text: '302 Found · Location: /my-account/change-email/sent', gives: 'where to go next' },
    { dir: 'req', text: 'GET /my-account/change-email/sent', gives: '' },
    { dir: 'res', text: '200 OK · “We’ve emailed maya@new.example. Click the link to confirm.”', gives: 'the result' },
  ];
  const caps = [
    'Maya wants to change her email address. Time runs downward in this diagram: the browser on the left, the café on the right.',
    '① The browser <b>loads</b> the change-email page.',
    '② The reply carries the form, with a fresh token in a hidden field. The browser needs this for the next step.',
    '③ Maya types her new address and presses Save. The browser <b>sends</b> the form, token included.',
    '④ The server checks the token, records the change as pending, and replies with a <b>redirect</b>.',
    '⑤ The browser follows the redirect by itself.',
    '⑥ The result page says what happens next: a confirmation link has gone to the new address. Three requests, each depending on the one before.',
  ];
  createScene({
    root: $('#ms-seq'), captionEl: $('#ms-caption'), controlsEl: $('#ms-controls'), interval: 3800,
    steps: caps.map((caption, i) => ({
      caption,
      onEnter: () => {
        $('#ms-seq').innerHTML = '<div class="seq-head"><span>🌐 Browser</span><span>☕ cafe.example</span></div>'
          + MSGS.map((m, j) => `<div class="seq-row ${m.dir}${j < i ? ' shown' : ''}${j === i - 1 ? ' now' : ''}"><div class="seq-arrow"><span>${escapeHtml(m.text)}</span></div>${m.gives && j < i ? `<small>gives the browser ${m.gives}</small>` : ''}</div>`).join('');
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'Which of these is <em>not</em> a property of a good password-reset token?',
    options: [
      { text: 'It contains the member’s username, so it’s easy to read', correct: true, feedback: 'A good token is random. The server finds the account by looking the token up in its table.' },
      { text: 'It is long and random', correct: false, feedback: 'That one is a property of a good token, so it can’t be guessed.' },
      { text: 'It expires after a short time', correct: false, feedback: 'That one is a property of a good token, so old emails become harmless.' },
      { text: 'It works only once', correct: false, feedback: 'That one is a property of a good token, so the link can’t be reused.' },
    ],
  },
  {
    prompt: 'Maya resets her password, then clicks the same email link again. What should happen?',
    options: [
      { text: 'The site says the link is no longer valid', correct: true, feedback: 'The token was marked as used, so the server refuses it.' },
      { text: 'She can set yet another new password', correct: false, feedback: 'A reset token works only once.' },
      { text: 'She is logged straight in', correct: false, feedback: 'A used reset link does nothing. She logs in normally with her new password.' },
      { text: 'Her old password comes back', correct: false, feedback: 'The old password is gone. Only its replacement’s hash is stored now.' },
    ],
  },
  {
    prompt: 'A form has <code>&lt;input type="hidden" name="return_to" value="/my-account"&gt;</code>. Which is true?',
    options: [
      { text: 'Its value is sent with the form and can be seen in the page source', correct: true, feedback: 'Hidden only means not drawn on screen. It travels in the request like any field.' },
      { text: 'It is secret: only the server can see it', correct: false, feedback: 'The value is in the HTML your browser received, so anyone can view it.' },
      { text: 'It is never sent', correct: false, feedback: 'Hidden fields are sent along with the visible ones.' },
      { text: 'It is encrypted by the browser', correct: false, feedback: 'No. It’s plain text in the page and in the request body.' },
    ],
  },
  {
    prompt: 'Maya opens the settings page, then logs out and back in, then submits the old page’s form. What happens?',
    options: [
      { text: 'Refused: the form’s token belongs to her old session', correct: true, feedback: 'Her new session has a new token. Reloading the page fetches a form with the right one.' },
      { text: 'Accepted: she’s logged in', correct: false, feedback: 'Being logged in isn’t enough. The form’s token must match this session’s.' },
      { text: 'Accepted: tokens never change', correct: false, feedback: 'The café makes a new token for each session.' },
      { text: 'Her account is locked', correct: false, feedback: 'A token mismatch just refuses that one request (usually 403).' },
    ],
  },
  {
    prompt: 'Why must the browser load the change-email page before sending the change-email form?',
    options: [
      { text: 'Loading the page is how it gets the form’s fresh token', correct: true, feedback: 'Each step gives the browser something the next step needs: here, the token.' },
      { text: 'To warm up the server', correct: false, feedback: 'Servers don’t need warming up. The page delivers the form and its token.' },
      { text: 'It doesn’t need to: the order never matters', correct: false, feedback: 'In multi-step pages the order matters, because each reply feeds the next request.' },
      { text: 'To log Maya in again', correct: false, feedback: 'She is already logged in. The page provides the form and token.' },
    ],
  },
], { pick: 2 });

initPageChrome();
