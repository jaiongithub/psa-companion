// Module 9 · How your input travels: page wiring.
import { execute, renderTable, highlightSql, escapeHtml } from './sql-engine.js';
import { shopDb4 } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const { products } = shopDb4.tables;
const db = { tables: { products } };
const sqlText = (s) => `'${String(s).replace(/'/g, "''")}'`;
const mark = (s) => `<mark>${escapeHtml(s)}</mark>`;

/* ---------- Encoding helpers ---------- */
const UNRESERVED = /^[A-Za-z0-9\-_.~]$/;
const hex2 = (b) => b.toString(16).toUpperCase().padStart(2, '0');
const bytesOf = (c) => [...new TextEncoder().encode(c)];
const pctAlways = (c) => bytesOf(c).map((b) => `%${hex2(b)}`).join('');
const encChar = (c) => (UNRESERVED.test(c) ? c : pctAlways(c));
const urlEncode = (s) => [...s].map(encChar).join('');
const formEncode = (s) => urlEncode(s).replace(/%20/g, '+');
function urlDecode(s, plus = false) {
  try { return { ok: true, v: decodeURIComponent(plus ? s.replace(/\+/g, ' ') : s) }; } catch { return { ok: false, v: s }; }
}
/** Read a query string the way a website would: split on &, then on the first =, then decode. */
function readPairs(qs) {
  if (!qs) return [];
  return qs.split('&').filter((p) => p !== '').map((p) => {
    const i = p.indexOf('=');
    const name = i < 0 ? p : p.slice(0, i); const raw = i < 0 ? '' : p.slice(i + 1);
    const d = urlDecode(raw, true);
    return { name: urlDecode(name, true).v, raw, value: d.v, ok: d.ok };
  });
}
const NAMED = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const xmlEncode = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
/** Decode XML text content. Returns the pieces so pages can show each entity, or an error like a real XML reader. */
function xmlDecode(s) {
  const parts = []; let i = 0; let text = '';
  const re = /&(#x[0-9a-fA-F]+|#[0-9]+|[A-Za-z][A-Za-z0-9]*);/y;
  while (i < s.length) {
    const c = s[i];
    if (c === '<') return { ok: false, err: 'A < inside a value would start a new tag. Write it as &lt;.' };
    if (c !== '&') { text += c; i++; continue; }
    re.lastIndex = i; const m = re.exec(s);
    if (!m) return { ok: false, err: `The & at position ${i + 1} doesn't start an entity (an entity ends with ;). A real & must be written as &amp;.` };
    const body = m[1]; let ch; let kind;
    if (body[0] === '#') {
      const n = body[1] === 'x' ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      if (!(n > 0 && n <= 0x10ffff)) return { ok: false, err: `${m[0]} isn't a valid character number.` };
      ch = String.fromCodePoint(n); kind = body[1] === 'x' ? `number ${n} (hex ${body.slice(2).toUpperCase()})` : `number ${n}`;
    } else if (Object.hasOwn(NAMED, body)) { ch = NAMED[body]; kind = 'named'; } else {
      return { ok: false, err: `${m[0]} is not one of XML's five named entities (lt, gt, amp, quot, apos). Web pages know more names, XML doesn't.` };
    }
    if (text) { parts.push({ text }); text = ''; }
    parts.push({ raw: m[0], ch, kind }); i += m[0].length;
  }
  if (text) parts.push({ text });
  return { ok: true, parts, value: parts.map((p) => (p.raw ? p.ch : p.text)).join('') };
}

/* ---------- Display helpers ---------- */
/** Build a raw HTTP message. All pieces passed in are already-escaped HTML. */
function httpHtml({ first, headers = [], body = '' }) {
  return `${first}\n${headers.map(([n, v]) => `<span class="hn">${n}:</span> ${v}`).join('\n')}${body ? `\n\n<span class="bd">${body}</span>` : ''}`;
}
const reqLine = (method, path) => `<span class="m">${method}</span> ${path} HTTP/1.1`;
const resLine = (status = '200 OK') => `HTTP/1.1 <span class="m">${status}</span>`;
const byteLen = (s) => new TextEncoder().encode(s).length;
// Leading and trailing spaces are invisible, so they are drawn as · to make them noticeable.
const show = (v) => (v === '' ? '<span style="color:var(--muted)">(empty)</span>' : escapeHtml(v).replace(/^ +| +$/g, (m) => '<span class="sp" title="space">·</span>'.repeat(m.length)));
function pairsTable(pairs) {
  if (!pairs.length) return '<p class="result-meta">No values at all.</p>';
  return `<div class="table-wrap"><table class="data"><thead><tr><th>name</th><th>as sent</th><th>after decoding</th></tr></thead><tbody>${
    pairs.map((p) => `<tr><td>${escapeHtml(p.name)}</td><td>${p.raw === '' ? '' : escapeHtml(p.raw)}</td><td>${p.ok ? show(p.value) : '<span style="color:var(--bad)">couldn\'t decode</span>'}</td></tr>`).join('')
  }</tbody></table></div>`;
}
const URL_RE = /^([A-Za-z]+:\/\/)?([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/;
function urlParts(url, focus = null) {
  const m = URL_RE.exec(url) || [];
  const parts = [['u-scheme', m[1]], ['u-host', m[2]], ['u-path', m[3]], ['u-query', m[4]], ['u-frag', m[5]]].filter(([, v]) => v);
  return parts.map(([c, v]) => `<span class="${c}${focus && focus !== c ? ' dim' : ''}">${escapeHtml(v)}</span>`).join('');
}

/* ------------------------------------------------------------------ *
 * 1a · Address animation
 * ------------------------------------------------------------------ */
(function addressScene() {
  const url = 'https://shop.example/products?category=Gifts&sort=price';
  const pairs = readPairs('category=Gifts&sort=price');
  const steps = [
    { f: null, caption: 'A whole web address. It looks like one long piece of text, but it has separate parts.' },
    { f: 'u-host', caption: 'The <b>host</b>, <code>shop.example</code>, says which website to contact.' },
    { f: 'u-path', caption: 'The <b>path</b>, <code>/products</code>, says which page on that website.' },
    { f: 'u-query', caption: 'After <code>?</code> comes the <b>query string</b>: values for the page to use.' },
    { f: 'u-query', table: true, caption: '<code>&amp;</code> separates the pairs, and <code>=</code> splits each name from its value. Two parameters: category and sort.' },
    { f: 'u-query', table: true, sql: true, caption: 'The website takes the values and uses them, for example to fill in its query.' },
  ];
  createScene({
    root: $('#ad-url'), captionEl: $('#ad-caption'), controlsEl: $('#ad-controls'), interval: 3400,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        $('#ad-url').innerHTML = urlParts(url, s.f);
        $('#ad-pairs').innerHTML = (s.table ? `<div class="pair-cards">${pairs.map((p) => `<div class="pair-card"><span class="u-name">${p.name}</span> = <span class="u-val">${p.value}</span></div>`).join('')}</div>` : '')
          + (s.sql ? `<div class="live-sql" style="margin-top:.6rem">${highlightSql("SELECT name, price FROM products WHERE category = 'Gifts' ORDER BY price")}</div>` : '');
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 1b · Address reader
 * ------------------------------------------------------------------ */
(function addressReader() {
  const input = $('#ar-input');
  const chips = [
    'https://shop.example/products?category=Gifts&sort=price',
    'https://shop.example/search?q=board%20game',
    'https://shop.example/product?id=3#reviews',
    'https://shop.example/search?q=Tea+%26+Cake&page=2',
    'https://shop.example/about',
  ];
  $('#ar-chips').innerHTML = chips.map((c, i) => `<button type="button" class="chip" data-i="${i}">Example ${i + 1}</button>`).join('');
  function run() {
    const url = input.value.trim();
    const m = URL_RE.exec(url) || [];
    $('#ar-url').innerHTML = urlParts(url) || '&nbsp;';
    const rows = [['Host', m[2] || '(none)'], ['Path', m[3] || '/'], ['Query string', m[4] ? m[4].slice(1) : '(none)']];
    if (m[5]) rows.push(['Fragment', `${m[5]}  (kept by the browser, never sent)`]);
    $('#ar-out').innerHTML = `<div class="part-list">${rows.map(([k, v]) => `<div><span>${k}</span><code>${escapeHtml(v)}</code></div>`).join('')}</div>`
      + (m[4] ? `<div class="sub-label">The parameters</div>${pairsTable(readPairs(m[4].slice(1)))}` : '<p class="result-meta">No query string, so this page gets no values from the address.</p>');
  }
  $('#ar-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { input.value = chips[b.dataset.i]; run(); } });
  input.addEventListener('input', run);
  input.value = chips[0];
  run();
})();

/* ------------------------------------------------------------------ *
 * 2a · Form → request animation
 * ------------------------------------------------------------------ */
function mockForm(q, cat, label = 'Search') {
  const box = (v) => `<span style="display:inline-block;min-width:8rem;border:1px solid #cbd5e1;border-radius:6px;padding:.2rem .45rem;background:#fff;font-family:var(--mono);font-size:.85rem">${v ? escapeHtml(v) : '&nbsp;'}</span>`;
  return `<h5>Find a product</h5>
    <div style="display:grid;gap:.5rem;font-size:.85rem">
      <div>Search ${box(q)}</div>
      <div>Category ${box(cat)}</div>
      <div><span style="display:inline-block;background:#0f766e;color:#fff;border-radius:6px;padding:.2rem .7rem;font-weight:700">${label}</span></div>
    </div>`;
}
(function formScene() {
  const host = '<span class="hn">Host:</span> shop.example';
  const steps = [
    { url: 'shop.example/search', form: ['', ''], box: '<span style="color:var(--muted)">(nothing sent yet)</span>', caption: 'A search form with two boxes. Each box has a name the website knows: <code>q</code> and <code>cat</code>.' },
    { url: 'shop.example/search', form: ['Duck', 'Gifts'], box: '<span style="color:var(--muted)">(nothing sent yet)</span>', caption: 'The visitor fills in <b>Duck</b> and <b>Gifts</b>, then presses Search.' },
    { url: 'shop.example/search?q=Duck&cat=Gifts', form: ['Duck', 'Gifts'], box: `${reqLine('GET', `/search${mark('?q=Duck&cat=Gifts')}`)}\n${host}`, caption: 'With <b>GET</b>, the values become a query string on the path. They appear in the address bar too.' },
    { url: 'shop.example/search', form: ['Duck', 'Gifts'], box: httpHtml({ first: reqLine('POST', '/search'), headers: [['Host', 'shop.example'], ['Content-Type', 'application/x-www-form-urlencoded'], ['Content-Length', String(byteLen('q=Duck&cat=Gifts'))]], body: mark('q=Duck&cat=Gifts') }), caption: 'With <b>POST</b>, the same pairs travel in the <b>body</b>, after a blank line. The address bar stays clean.' },
    { url: 'shop.example/search', form: ['Duck', 'Gifts'], box: `<span style="color:var(--muted)">The website reads, either way:</span>\n  q   = <mark>Duck</mark>\n  cat = <mark>Gifts</mark>`, caption: 'Either way the website ends up with the same two values: q is Duck, cat is Gifts.' },
  ];
  createScene({
    root: $('#rq-box'), captionEl: $('#rq-caption'), controlsEl: $('#rq-controls'), interval: 3600,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => { $('#rq-url').textContent = s.url; $('#rq-form').innerHTML = mockForm(...s.form); $('#rq-box').innerHTML = s.box; },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 2b · Form sender
 * ------------------------------------------------------------------ */
(function formSender() {
  let method = 'GET';
  function run() {
    const q = $('#fm-q').value; const cat = $('#fm-cat').value;
    const body = `q=${formEncode(q)}&cat=${formEncode(cat)}`;
    $('#fm-req').innerHTML = method === 'GET'
      ? httpHtml({ first: reqLine('GET', `/search?${mark(body)}`), headers: [['Host', 'shop.example']] })
      : httpHtml({ first: reqLine('POST', '/search'), headers: [['Host', 'shop.example'], ['Content-Type', 'application/x-www-form-urlencoded'], ['Content-Length', String(byteLen(body))]], body: mark(body) });
    $('#fm-read').innerHTML = pairsTable(readPairs(body))
      + `<p class="result-meta">${method === 'GET' ? 'Sent in the address (top line).' : 'Sent in the body. Content-Length counts its characters.'}${/[^A-Za-z0-9\-_.~]/.test(q) ? ' Some characters in the search were encoded on the way: see section 4.' : ''}</p>`;
  }
  $('#fm-method').addEventListener('click', (e) => {
    const b = e.target.closest('[data-m]'); if (!b) return;
    method = b.dataset.m; $('#fm-method').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
  });
  $('#fm-q').addEventListener('input', run); $('#fm-cat').addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 3 · Cookies
 * ------------------------------------------------------------------ */
function msg(dir, html) {
  return `<div class="msg ${dir}"><div class="who">${dir === 'req' ? 'Browser → shop.example' : 'shop.example → Browser'}</div><pre class="http">${html}</pre></div>`;
}
const jarHtml = (jar, fresh = '') => (jar.size ? [...jar].map(([k, v]) => `<span class="cookie${k === fresh ? ' fresh' : ''}">🍪 ${escapeHtml(k)}=${escapeHtml(v)}</span>`).join('') : '<span class="result-meta">The jar is empty.</span>');
const cookieHeader = (jar) => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');

(function cookieScene() {
  const steps = [
    { m: [msg('req', httpHtml({ first: reqLine('GET', '/'), headers: [['Host', 'shop.example']] }))], jar: [], caption: 'First visit. The jar is empty, so the request has <b>no Cookie header</b>.' },
    { m: [msg('req', httpHtml({ first: reqLine('GET', '/'), headers: [['Host', 'shop.example']] })), msg('res', httpHtml({ first: resLine(), headers: [['Content-Type', 'text/html'], ['Set-Cookie', mark('theme=dark')]] }))], jar: [], caption: 'The website answers, and its response includes <code>Set-Cookie: theme=dark</code>.' },
    { m: [msg('res', httpHtml({ first: resLine(), headers: [['Content-Type', 'text/html'], ['Set-Cookie', 'theme=dark']] }))], jar: [['theme', 'dark']], fresh: 'theme', caption: 'The browser puts <b>theme=dark</b> in its jar for shop.example.' },
    { m: [msg('req', httpHtml({ first: reqLine('GET', '/products'), headers: [['Host', 'shop.example'], ['Cookie', mark('theme=dark')]] }))], jar: [['theme', 'dark']], caption: 'On the next request, the browser adds a <b>Cookie</b> header by itself. Nobody typed it.' },
    { m: [msg('res', httpHtml({ first: resLine(), headers: [['Set-Cookie', mark('basket=3')]] })), msg('req', httpHtml({ first: reqLine('GET', '/basket'), headers: [['Host', 'shop.example'], ['Cookie', mark('theme=dark; basket=3')]] }))], jar: [['theme', 'dark'], ['basket', '3']], fresh: 'basket', caption: 'A second cookie joins the first. From now on <b>both</b> ride along, separated by <code>;</code>.' },
  ];
  createScene({
    root: $('#ck-convo'), captionEl: $('#ck-caption'), controlsEl: $('#ck-controls'), interval: 3800,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => { $('#ck-convo').innerHTML = s.m.join(''); $('#ck-jar').innerHTML = jarHtml(new Map(s.jar), s.fresh); },
    })),
  });
})();

(function cookieJar() {
  const jar = new Map(); let basket = 0;
  const actions = [
    { id: 'open', label: 'Open a page', path: '/products' },
    { id: 'theme', label: 'Switch colour theme', path: '/settings', set: () => ['theme', jar.get('theme') === 'dark' ? 'light' : 'dark'] },
    { id: 'basket', label: 'Add to basket', path: '/basket/add', set: () => ['basket', String(++basket)] },
    { id: 'lang', label: 'Choose French', path: '/settings', set: () => ['lang', 'fr'] },
    { id: 'clear', label: 'Clear cookies' },
  ];
  $('#cj-actions').innerHTML = actions.map((a) => `<button type="button" class="chip" data-a="${a.id}">${a.label}</button>`).join('');
  function act(a) {
    if (a.id === 'clear') {
      jar.clear(); basket = 0;
      $('#cj-jar').innerHTML = jarHtml(jar);
      $('#cj-log').innerHTML = '<p class="result-meta">You emptied the jar in your browser. The next request carries no cookies, so the website no longer remembers your choices.</p>';
      return;
    }
    const headers = [['Host', 'shop.example']];
    if (jar.size) headers.push(['Cookie', mark(cookieHeader(jar))]);
    const req = msg('req', httpHtml({ first: reqLine(a.id === 'open' ? 'GET' : 'POST', a.path), headers }));
    let res; let fresh = '';
    if (a.set) {
      const [k, v] = a.set(); jar.set(k, v); fresh = k;
      res = msg('res', httpHtml({ first: resLine(), headers: [['Set-Cookie', mark(`${k}=${v}`)]] }));
    } else {
      res = msg('res', httpHtml({ first: resLine(), headers: [['Content-Type', 'text/html']] }));
    }
    $('#cj-jar').innerHTML = jarHtml(jar, fresh);
    const sentNote = headers[1] ? 'The request carried every cookie the jar held when it left.' : 'The jar was empty when this request left, so it had no Cookie header.';
    $('#cj-log').innerHTML = req + res + `<p class="result-meta">${sentNote}${fresh ? ` The response set <b>${fresh}</b>, which joins the jar for next time.` : ''}</p>`;
  }
  $('#cj-actions').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) act(actions.find((a) => a.id === b.dataset.a)); });
  $('#cj-jar').innerHTML = jarHtml(jar);
  $('#cj-log').innerHTML = '<p class="result-meta">Press a button to send a request.</p>';
})();

/* ------------------------------------------------------------------ *
 * 4a · Encoding animation
 * ------------------------------------------------------------------ */
function charCells(text, reveal, skip = false) {
  return [...text].map((c) => {
    const safe = UNRESERVED.test(c); const code = safe ? c : pctAlways(c);
    const shown = !skip && (safe ? reveal('safe') : reveal(c));
    const cls = safe ? 'safe' : 'special';
    return `<div class="ec ${cls}${shown ? ' on' : ''}"><b>${c === ' ' ? '␣' : escapeHtml(c)}</b><span>${shown ? escapeHtml(code) : '&nbsp;'}</span></div>`;
  }).join('');
}
(function encodeScene() {
  const value = 'Tea & Cake = 5%';
  const steps = [
    { r: [], caption: 'The value to send: <b>Tea &amp; Cake = 5%</b>. It has spaces, an &amp;, an = and a %, all of which mean something in an address.' },
    { r: ['safe'], caption: 'Letters and digits are <b>safe</b>: they pass through exactly as they are.' },
    { r: ['safe', ' '], caption: 'A space can\'t appear in an address. It becomes <b>%20</b> (32 in decimal is 20 in hex).' },
    { r: ['safe', ' ', '&', '='], caption: '<b>&amp;</b> would start a new pair and <b>=</b> would split name from value, so they become <b>%26</b> and <b>%3D</b>.' },
    { r: ['safe', ' ', '&', '=', '%'], caption: 'And <b>%</b> itself becomes <b>%25</b>, so it isn\'t mistaken for the start of a code.' },
    { r: ['safe', ' ', '&', '=', '%'], back: true, caption: 'The website decodes it and gets back exactly <b>Tea &amp; Cake = 5%</b>.' },
  ];
  createScene({
    root: $('#en-chars'), captionEl: $('#en-caption'), controlsEl: $('#en-controls'), interval: 3600,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        const rev = (k) => s.r.includes(k);
        $('#en-chars').innerHTML = charCells(value, rev);
        const out = [...value].map((c) => { const safe = UNRESERVED.test(c); const k = safe ? 'safe' : c; return rev(k) ? `<span class="${safe ? '' : 'enc'}">${escapeHtml(encChar(c))}</span>` : `<span class="pend">${c === ' ' ? '␣' : escapeHtml(c)}</span>`; }).join('');
        $('#en-out').innerHTML = s.back
          ? `<span style="color:var(--muted)">?search=</span>${escapeHtml(urlEncode(value))}<br><span style="color:var(--muted)">decoded →</span> <span class="u-val">${escapeHtml(value)}</span>`
          : `<span style="color:var(--muted)">?search=</span>${out}`;
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 4b · Encoder
 * ------------------------------------------------------------------ */
(function encoder() {
  const input = $('#ue-input'); const skip = $('#ue-skip');
  const chips = ['Tea & Cake', '50% off', 'a=b', 'What?', 'Crème brûlée', '#1 gift', 'Board Game'];
  $('#ue-chips').innerHTML = chips.map((c) => `<button type="button" class="chip" data-v="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('');
  function run() {
    const v = input.value;
    $('#ue-chars').innerHTML = charCells(v, () => true, skip.checked);
    const sent = skip.checked ? v : urlEncode(v);
    const url = `shop.example/search?q=${sent}&page=1`;
    $('#ue-url').innerHTML = `shop.example/search?q=<mark>${escapeHtml(sent)}</mark>&amp;page=1`;
    const qs = (URL_RE.exec(url) || [])[4] || '';
    const pairs = readPairs(qs.slice(1));
    const q = pairs.find((p) => p.name === 'q');
    const same = q && q.ok && q.value === v && pairs.length === 2 && pairs[1].name === 'page';
    let note;
    if (same) {
      note = !skip.checked ? '✔ The website read back exactly what you typed.'
        : v === urlEncode(v) ? '✔ This value is only letters and digits, so encoding changes nothing anyway.'
          : '✔ This one happened to survive, but only by luck. Encoding every special character means a value can never be misread.';
    }
    else {
      const bits = [];
      if (!q) bits.push('there is no q at all');
      else if (!q.ok) bits.push('the % isn\'t followed by two hex digits, so q couldn\'t be decoded');
      else if (q.value !== v) bits.push(`q came out as “${q.value}”, not “${v}”`);
      if (url.includes('#') && skip.checked) bits.push('everything after # was treated as the fragment, so it was never sent (page is gone too)');
      if (pairs.length > 2) bits.push('the value was split into extra parameters');
      note = `✘ Without encoding, ${bits.join('; ')}. (Real browsers fix a few characters for you, but not &, = or #.)`;
    }
    $('#ue-read').innerHTML = pairsTable(pairs) + `<p class="result-meta">${escapeHtml(note)}</p>`;
  }
  $('#ue-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { input.value = b.dataset.v; run(); } });
  input.addEventListener('input', run); skip.addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 5 · JSON and XML bodies
 * ------------------------------------------------------------------ */
(function formats() {
  const stores = { 1: 'Paris', 2: 'London', 3: 'Delhi' };
  let fmt = 'form';
  $('#fx-product').innerHTML = products.rows.map((p) => `<option value="${p.id}"${p.id === 3 ? ' selected' : ''}>${p.id} · ${escapeHtml(p.name)}</option>`).join('');
  function run() {
    const product = $('#fx-product').value; const store = $('#fx-store').value;
    let ct; let body; let read;
    if (fmt === 'form') {
      ct = 'application/x-www-form-urlencoded'; body = `product=${product}&store=${store}`;
      read = readPairs(body).map((p) => [p.name, p.value]);
    } else if (fmt === 'json') {
      ct = 'application/json'; body = `{"product": ${product}, "store": ${store}}`;
      read = Object.entries(JSON.parse(body)).map(([k, v]) => [k, String(v)]);
    } else {
      ct = 'application/xml'; body = `<?xml version="1.0"?>\n<request>\n  <product>${product}</product>\n  <store>${store}</store>\n</request>`;
      const doc = new DOMParser().parseFromString(body, 'application/xml');
      read = [...doc.documentElement.children].map((el) => [el.tagName, el.textContent]);
    }
    $('#fx-req').innerHTML = httpHtml({ first: reqLine('POST', '/availability'), headers: [['Host', 'shop.example'], ['Content-Type', mark(ct)], ['Content-Length', String(byteLen(body))]], body: escapeHtml(body) });
    const name = products.rows.find((p) => String(p.id) === read.find(([k]) => k === 'product')[1]).name;
    $('#fx-read').innerHTML = renderTable(['name', 'value'], read)
      + `<p class="result-meta">Same two values in every format: product ${product} (${escapeHtml(name)}) at store ${store} (${stores[store]}).</p>`;
  }
  $('#fx-type').addEventListener('click', (e) => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    fmt = b.dataset.f; $('#fx-type').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
  });
  $('#fx-product').addEventListener('change', run); $('#fx-store').addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 6a · Entity animation
 * ------------------------------------------------------------------ */
(function entityScene() {
  const inner = 'Fish &amp; Chips &lt;3 from Caf&#xE9; &#66;ob';
  const parts = xmlDecode(inner).parts;
  const groups = { named: ['&amp;', '&lt;'], num: ['&#xE9;', '&#66;'] };
  const steps = [
    { tags: false, done: [], caption: 'An XML value between <code>&lt;note&gt;</code> and <code>&lt;/note&gt;</code>. Four parts of it start with &amp; and end with ;.' },
    { tags: true, done: [], caption: 'The tags only mark where the value starts and ends. Everything between them is the value, still with its entities in.' },
    { tags: true, done: ['&amp;'], caption: '<code>&amp;amp;</code> becomes <b>&amp;</b>. A bare &amp; isn\'t allowed in XML, because it would look like the start of an entity.' },
    { tags: true, done: ['&amp;', '&lt;'], caption: '<code>&amp;lt;</code> becomes <b>&lt;</b>. A bare &lt; would look like the start of a new tag.' },
    { tags: true, done: [...groups.named, ...groups.num], caption: 'Numbers work too: <code>&amp;#xE9;</code> is character E9 (hex) = <b>é</b>, and <code>&amp;#66;</code> is character 66 = <b>B</b>.' },
    { tags: true, done: [...groups.named, ...groups.num], final: true, caption: 'The website gets plain text: <b>Fish &amp; Chips &lt;3 from Café Bob</b>. It never sees the entities.' },
  ];
  createScene({
    root: $('#xa-xml'), captionEl: $('#xa-caption'), controlsEl: $('#xa-controls'), interval: 3800,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        const body = parts.map((p) => (p.raw ? (s.done.includes(p.raw) ? `<span class="ent done">${escapeHtml(p.ch)}</span>` : `<span class="ent">${escapeHtml(p.raw)}</span>`) : escapeHtml(p.text))).join('');
        $('#xa-xml').innerHTML = `<span class="tag${s.tags ? ' dim' : ''}">&lt;note&gt;</span><span class="xval">${body}</span><span class="tag${s.tags ? ' dim' : ''}">&lt;/note&gt;</span>`;
        $('#xa-val').innerHTML = s.final ? `<span class="u-val">${escapeHtml(xmlDecode(inner).value)}</span>` : parts.map((p) => (p.raw ? (s.done.includes(p.raw) ? `<span class="u-val">${escapeHtml(p.ch)}</span>` : '<span class="pend">?</span>') : escapeHtml(p.text))).join('');
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 6b · Entity reader
 * ------------------------------------------------------------------ */
(function entityReader() {
  const input = $('#xe-input');
  const chips = ['Fish &amp; Chips', '&lt;b&gt;bold&lt;/b&gt;', '&#72;&#105;', '&#x48;&#x69;', '5 &gt; 3', 'Rock & Roll', '&copy; 2026'];
  $('#xe-chips').innerHTML = chips.map((c) => `<button type="button" class="chip" style="font-family:var(--mono)" data-v="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('');
  function run() {
    const r = xmlDecode(input.value);
    if (!r.ok) {
      $('#xe-out').innerHTML = `<div class="error-box"><b>An XML reader would refuse this.</b><br>${escapeHtml(r.err)}</div>`;
      return;
    }
    const ents = r.parts.filter((p) => p.raw);
    $('#xe-out').innerHTML = (ents.length ? renderTable(['entity', 'kind', 'becomes'], ents.map((p) => [p.raw, p.kind, p.ch === ' ' ? '(space)' : p.ch])) : '<p class="result-meta">No entities: the value is used exactly as written.</p>')
      + `<div class="sub-label">The value the website gets</div><div class="live-sql"><span class="u-val">${show(r.value)}</span></div>`;
  }
  $('#xe-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { input.value = b.dataset.v; run(); } });
  input.addEventListener('input', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 6c · Character numbers
 * ------------------------------------------------------------------ */
(function charNumbers() {
  const input = $('#cn-input');
  function run() {
    const chars = [...input.value];
    if (!chars.length) { $('#cn-out').innerHTML = '<p class="result-meta">Type at least one character.</p>'; return; }
    const rows = chars.map((c) => { const n = c.codePointAt(0); return [c === ' ' ? '(space)' : c, String(n), n.toString(16).toUpperCase(), `&#${n};`, `&#x${n.toString(16).toUpperCase()};`, pctAlways(c)]; });
    $('#cn-out').innerHTML = renderTable(['char', 'number', 'hex', 'XML', 'XML hex', 'URL'], rows, { className: 'cn-table' })
      + '<p class="result-meta">Each row\'s last three columns are different spellings of the same character. Letters never need the URL code, but it still decodes correctly.</p>';
  }
  input.addEventListener('input', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 7a · Journey animation
 * ------------------------------------------------------------------ */
(function journeyScene() {
  const v = 'Board Game';
  const stages = ['Typed', 'Sent', 'Unwrapped', 'Query', 'Result'];
  const sql = `SELECT name, price FROM products WHERE name = ${sqlText(v)}`;
  const res = execute(db, sql);
  const details = [
    `<div class="live-sql"><span class="u-val">${v}</span> <span style="color:var(--muted)">typed in the search box</span></div>`,
    `<pre class="http">${httpHtml({ first: reqLine('GET', `/search?name=${mark(urlEncode(v))}`), headers: [['Host', 'shop.example']] })}</pre>`,
    `<div class="live-sql">${escapeHtml(urlEncode(v))} <span style="color:var(--muted)">→ decoded →</span> <span class="u-val">${v}</span></div>`,
    `<div class="live-sql">${highlightSql(sql)}</div>`,
    renderTable(res.columns, res.rows),
  ];
  const captions = [
    'A visitor types <b>Board Game</b> into the search box.',
    'The browser sends it in the address. The space travels as <b>%20</b>.',
    'The website decodes the value: the %20 turns back into a space.',
    'Only the plain text, <b>Board Game</b>, is placed into the query as a text value.',
    'The database finds the matching product and the page shows it.',
  ];
  createScene({
    root: $('#jy-detail'), captionEl: $('#jy-caption'), controlsEl: $('#jy-controls'), interval: 3400,
    steps: captions.map((caption, i) => ({
      caption,
      onEnter: () => {
        $('#jy-pipe').innerHTML = stages.map((s, j) => `<li class="${j < i ? 'done' : j === i ? 'active' : ''}"><b>${j + 1} · ${s}</b></li>`).join('');
        $('#jy-detail').innerHTML = details[i];
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 7b · Pick a route
 * ------------------------------------------------------------------ */
(function routes() {
  let route = 'url';
  const words = [...products.rows.map((p) => p.name), 'Fish & Chips'];
  $('#rt-word').innerHTML = words.map((w) => `<option${w === 'Board Game' ? ' selected' : ''}>${escapeHtml(w)}</option>`).join('');
  function run() {
    const v = $('#rt-word').value;
    let req; let decoded; let how;
    if (route === 'url') {
      const s = urlEncode(v);
      req = httpHtml({ first: reqLine('GET', `/search?name=${mark(s)}`), headers: [['Host', 'shop.example']] });
      decoded = readPairs(`name=${s}`)[0].value; how = 'URL-decoded from the query string';
    } else if (route === 'form') {
      const body = `name=${formEncode(v)}`;
      req = httpHtml({ first: reqLine('POST', '/search'), headers: [['Host', 'shop.example'], ['Content-Type', 'application/x-www-form-urlencoded'], ['Content-Length', String(byteLen(body))]], body: mark(body) });
      decoded = readPairs(body)[0].value; how = 'URL-decoded from the body (+ means space)';
    } else if (route === 'cookie') {
      const s = urlEncode(v);
      req = httpHtml({ first: reqLine('GET', '/search'), headers: [['Host', 'shop.example'], ['Cookie', `last_search=${mark(s)}`]] });
      decoded = urlDecode(s).v; how = 'read from the Cookie header, then URL-decoded (cookie values can\'t hold spaces or ;)';
    } else {
      const body = `<search><name>${xmlEncode(v)}</name></search>`;
      req = httpHtml({ first: reqLine('POST', '/search'), headers: [['Host', 'shop.example'], ['Content-Type', 'application/xml'], ['Content-Length', String(byteLen(body))]], body: escapeHtml(body).replace(escapeHtml(xmlEncode(v)), mark(xmlEncode(v))) });
      decoded = new DOMParser().parseFromString(body, 'application/xml').querySelector('name').textContent; how = v.includes('&') ? 'read from the XML (the &amp;amp; entity became &amp;)' : 'read from the XML (spaces need no entity there)';
    }
    $('#rt-req').innerHTML = req;
    $('#rt-val').innerHTML = `<span class="u-val">${show(decoded)}</span> <span style="color:var(--muted);font-family:var(--sans);font-size:.85rem">· ${how}</span>`;
    const sql = `SELECT name, price FROM products WHERE name = ${sqlText(decoded)}`;
    $('#rt-sql').innerHTML = highlightSql(sql);
    const r = execute(db, sql);
    $('#rt-out').innerHTML = renderTable(r.columns, r.rows) + `<p class="result-meta">${decoded === v ? 'The query got exactly the value that was chosen.' : 'Something changed on the way!'}${r.rows.length ? '' : ' The shop doesn\'t sell this, so nothing matched.'}</p>`;
  }
  $('#rt-route').addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    route = b.dataset.r; $('#rt-route').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); run();
  });
  $('#rt-word').addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 8 · Workbench
 * ------------------------------------------------------------------ */
(function workbench() {
  const input = $('#wb-input'); const out = $('#wb-out');
  const examples = ['Tea & Cake = 5%', 'Board%20Game', '&#72;&#105; &lt;3', 'Caf%C3%A9', 'Fish &amp; Chips'];
  $('#wb-examples').innerHTML = examples.map((x) => `<button type="button" class="chip" style="font-family:var(--mono)" data-v="${escapeHtml(x)}">${escapeHtml(x)}</button>`).join('');
  const names = { uenc: 'URL-encode', udec: 'URL-decode', xenc: 'XML-encode', xdec: 'XML-decode' };
  let current = input.value; let steps = [];
  function render() {
    out.innerHTML = `<li><span class="wb-op">start</span><code>${show(input.value)}</code></li>`
      + steps.map((s) => `<li class="${s.err ? 'err' : ''}"><span class="wb-op">${names[s.op]}</span>${s.err ? `<span>${escapeHtml(s.err)}</span>` : `<code>${show(s.v)}</code>${s.same ? ' <span class="result-meta">(no change)</span>' : ''}`}</li>`).join('');
  }
  function reset() { current = input.value; steps = []; render(); }
  $('#wb-actions').addEventListener('click', (e) => {
    const b = e.target.closest('[data-op]'); if (!b) return;
    const op = b.dataset.op; let v; let err = '';
    if (op === 'uenc') v = urlEncode(current);
    else if (op === 'udec') { const r = urlDecode(current); if (r.ok) v = r.v; else err = 'Can\'t decode: a % must be followed by two hex digits that form a real character.'; }
    else if (op === 'xenc') v = xmlEncode(current);
    else { const r = xmlDecode(current); if (r.ok) v = r.value; else err = r.err; }
    if (err) steps.push({ op, err }); else { steps.push({ op, v, same: v === current }); current = v; }
    if (steps.length > 8) steps.shift();
    render();
  });
  $('#wb-examples').addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { input.value = b.dataset.v; reset(); } });
  $('#wb-reset').addEventListener('click', reset);
  input.addEventListener('input', reset);
  reset();
})();

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'Which part of this address is the query string?',
    code: 'https://shop.example/products?category=Gifts&sort=price#top',
    options: [
      { text: 'category=Gifts&sort=price', correct: true, feedback: 'Everything between ? and # is the query string: two name=value pairs.' },
      { text: '/products', correct: false, feedback: "That's the path: which page on the site." },
      { text: '#top', correct: false, feedback: "That's the fragment. The browser keeps it and never sends it." },
      { text: 'shop.example', correct: false, feedback: "That's the host: which website." },
    ],
  },
  {
    prompt: 'A form is sent with <code>POST</code>. Where are its values?',
    options: [
      { text: 'In the request body, after the blank line', correct: true, feedback: 'POST puts the same name=value pairs in the body instead of the address.' },
      { text: 'In the address bar', correct: false, feedback: "That's GET. With POST the address stays clean." },
      { text: 'In a cookie', correct: false, feedback: 'Cookies are set by the website with Set-Cookie. A form doesn\'t create them.' },
      { text: 'Nowhere: POST sends no values', correct: false, feedback: 'POST exists exactly to send values, in the body.' },
    ],
  },
  {
    prompt: 'In an address, what does <code>%20</code> stand for?',
    options: [
      { text: 'A space', correct: true, feedback: 'A space is character 32, which is 20 in hexadecimal.' },
      { text: 'The number 20', correct: false, feedback: 'The 20 is hexadecimal and names a character: 32 in decimal, a space.' },
      { text: 'A percent sign', correct: false, feedback: 'A real percent sign is written %25. The % here starts a code.' },
      { text: 'Nothing; it is removed', correct: false, feedback: 'The website decodes it into a character; it isn\'t thrown away.' },
    ],
  },
  {
    prompt: 'A response includes <code>Set-Cookie: theme=dark</code>. What happens next?',
    options: [
      { text: 'Later requests to that site carry Cookie: theme=dark', correct: true, feedback: 'The browser stores it and sends it back on every request to the same site.' },
      { text: 'The browser sends it back only once', correct: false, feedback: 'It rides along on every request until it expires or is cleared.' },
      { text: 'Every website receives it', correct: false, feedback: 'Cookies are kept per site. Only shop.example gets it back.' },
      { text: 'The visitor has to type it in', correct: false, feedback: 'Nobody types cookies: the browser adds the Cookie header by itself.' },
    ],
  },
  {
    prompt: 'Inside an XML value, what does <code>&amp;#x41;</code> stand for?',
    options: [
      { text: 'The letter A', correct: true, feedback: '&#x means a hexadecimal character number: 41 in hex is 65, the letter A.' },
      { text: 'The text “x41”', correct: false, feedback: 'The & and ; mark it as an entity, so it\'s read as a single character.' },
      { text: 'The number 41', correct: false, feedback: 'The x means 41 is hexadecimal and names a character: A.' },
      { text: 'An error', correct: false, feedback: 'It\'s a valid character reference. Any character can be written by number.' },
    ],
  },
], { pick: 2 });

initPageChrome();
