// Module 8 · Connecting and summarising data: page wiring.
import { execute, renderTable, highlightSql, escapeHtml, formatValue, SqlError } from './sql-engine.js';
import { shopDb4 } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { mountPlayground } from './playground.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const { products, orders, archive } = shopDb4.tables;
const db = { tables: { products, orders, archive } };
const sqlText = (s) => `'${String(s).replace(/'/g, "''")}'`;
const names = products.rows.map((p) => p.name);

function errorBox(err) {
  return `<div class="error-box"><b>The database couldn't run that.</b><br>${escapeHtml(err.message)}${err.hint ? `<br><span style="color:var(--muted)">${escapeHtml(err.hint)}</span>` : ''}</div>`;
}
function attempt(sql) {
  try { return { ok: true, res: execute(db, sql) }; } catch (err) { if (!(err instanceof SqlError)) throw err; return { ok: false, err }; }
}

/* ---------- LIKE helpers: colour the parts of a name that each pattern piece matched ---------- */
function pieces(pattern) {
  const out = [];
  for (const c of pattern) {
    if (c === '%' || c === '_') out.push({ t: c });
    else if (out.length && out[out.length - 1].t === 'lit') out[out.length - 1].s += c;
    else out.push({ t: 'lit', s: c });
  }
  return out;
}
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function markMatch(name, pattern) {
  const ps = pieces(pattern);
  const m = new RegExp(`^${ps.map((p) => (p.t === '%' ? '(.*?)' : p.t === '_' ? '(.)' : `(${esc(p.s)})`)).join('')}$`, 's').exec(name);
  if (!m) return null;
  return ps.map((p, i) => {
    const txt = escapeHtml(m[i + 1]);
    if (!txt) return '';
    return `<span class="${p.t === '%' ? 'lk-any' : p.t === '_' ? 'lk-one' : 'lk-lit'}">${txt}</span>`;
  }).join('');
}
function nameCards(host, pattern, neg = false) {
  const kept = new Set(execute(db, `SELECT name FROM products WHERE name ${neg ? 'NOT ' : ''}LIKE ${sqlText(pattern)}`).rows.map(([n]) => n));
  host.innerHTML = names.map((n) => {
    const marked = markMatch(n, pattern);
    return `<div class="${kept.has(n) ? 'hit' : 'miss'}">${kept.has(n) ? '✔' : '✘'} ${marked && !neg ? marked : escapeHtml(n)}</div>`;
  }).join('');
  return kept.size;
}

/* ------------------------------------------------------------------ *
 * 1a · Pattern animation
 * ------------------------------------------------------------------ */
(function likeScene() {
  const steps = [
    { p: 'Rubber Duck', caption: 'With no wildcards, LIKE is just like <code>=</code>: only the exact name matches.' },
    { p: 'B%', caption: '<b>B%</b>: a B, then <b>anything</b>. Only names starting with a capital B match.' },
    { p: '%Box', caption: '<b>%Box</b>: anything, as long as the name <b>ends</b> with Box.' },
    { p: '%a%', caption: '<b>%a%</b>: an a <b>anywhere</b>. The first % takes what comes before it, the second what comes after.' },
    { p: '_ea%', caption: '<b>_ea%</b>: exactly <b>one</b> character, then “ea”, then anything. Only Tea Infuser fits.' },
  ];
  createScene({
    root: $('#lk-names'), captionEl: $('#lk-caption'), controlsEl: $('#lk-controls'), interval: 3600,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        $('#lk-sql').innerHTML = highlightSql(`SELECT name FROM products WHERE name LIKE ${sqlText(s.p)}`);
        nameCards($('#lk-names'), s.p);
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 1b · Pattern tester
 * ------------------------------------------------------------------ */
(function tester() {
  const input = $('#pt-input'); const neg = $('#pt-not');
  const chips = ['%e_', 'S%', '%a%', '%e', '____ %', '%Mug', 'b%'];
  $('#pt-chips').innerHTML = chips.map((c) => `<button type="button" class="chip" data-p="${escapeHtml(c)}" style="font-family:var(--mono);white-space:pre">${escapeHtml(c)}</button>`).join('');
  function run() {
    const p = input.value;
    $('#pt-sql').innerHTML = highlightSql(`SELECT name FROM products WHERE name ${neg.checked ? 'NOT ' : ''}LIKE ${sqlText(p)}`);
    const n = nameCards($('#pt-names'), p, neg.checked);
    $('#pt-meta').textContent = `${n} of ${names.length} products kept`;
  }
  $('#pt-chips').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { input.value = b.dataset.p; run(); } });
  input.addEventListener('input', run);
  neg.addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 2 · IN
 * ------------------------------------------------------------------ */
(function inList() {
  const cats = ['Gifts', 'Home', 'Kitchen'];
  const on = new Set(['Gifts', 'Home']);
  const neg = $('#in-not');
  $('#in-cats').innerHTML = cats.map((c) => `<button type="button" class="chip" data-c="${c}" aria-pressed="${on.has(c)}">${c}</button>`).join('');
  function run() {
    const list = cats.filter((c) => on.has(c));
    if (!list.length) {
      $('#in-sql').textContent = '';
      $('#in-or').textContent = 'Tick at least one category: an IN list can\'t be empty.';
      $('#in-names').innerHTML = '';
      return;
    }
    const inSql = `SELECT name FROM products WHERE category ${neg.checked ? 'NOT ' : ''}IN (${list.map(sqlText).join(', ')})`;
    const orCond = list.map((c) => `category = ${sqlText(c)}`).join(' OR ');
    const orSql = `SELECT name FROM products WHERE ${neg.checked ? `NOT (${orCond})` : orCond}`;
    $('#in-sql').innerHTML = highlightSql(inSql);
    $('#in-or').innerHTML = `Same as: ${highlightSql(orSql)}`;
    const a = execute(db, inSql).rows.map(([n]) => n); const b = execute(db, orSql).rows.map(([n]) => n);
    const kept = new Set(a);
    $('#in-names').innerHTML = products.rows.map((p) => `<div class="${kept.has(p.name) ? 'hit' : 'miss'}">${kept.has(p.name) ? '✔' : '✘'} ${escapeHtml(p.name)} <span style="color:var(--muted)">· ${p.category}</span></div>`).join('')
      + `<div style="grid-column:1/-1;border:0;background:none;color:var(--muted);font-family:var(--sans)">${a.length} rows · the OR version keeps ${b.length}: ${a.join() === b.join() ? 'the same rows ✔' : 'different rows'}</div>`;
  }
  $('#in-cats').addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    if (on.has(b.dataset.c)) on.delete(b.dataset.c); else on.add(b.dataset.c);
    b.setAttribute('aria-pressed', String(on.has(b.dataset.c)));
    run();
  });
  neg.addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 3a · Summary animation
 * ------------------------------------------------------------------ */
(function summaryScene() {
  const rows = products.rows;
  const minP = Math.min(...rows.map((r) => r.price)); const maxP = Math.max(...rows.map((r) => r.price));
  const steps = [
    { fn: 'COUNT(*)', cls: () => 'lit', caption: '<b>COUNT(*)</b> counts every row: nine products give back the single number 9.' },
    { fn: 'COUNT(released)', cls: (r) => (r.released == null ? 'skipnull' : 'lit'), caption: '<b>COUNT(released)</b> skips rows where released is NULL. The Mystery Gadget has no date, so the answer is 8.' },
    { fn: 'MIN(price)', cls: (r) => (r.price === minP ? 'lit' : ''), caption: '<b>MIN(price)</b> looks at every price and gives back the smallest.' },
    { fn: 'MAX(price)', cls: (r) => (r.price === maxP ? 'lit' : ''), caption: '<b>MAX(price)</b> gives back the largest.' },
    { fn: 'SUM(price)', cls: () => 'lit', caption: '<b>SUM(price)</b> adds all nine prices together.' },
    { fn: 'AVG(price)', cls: () => 'lit', caption: '<b>AVG(price)</b> is the sum divided by the count: the average price.' },
  ];
  createScene({
    root: $('#sm-table'), captionEl: $('#sm-caption'), controlsEl: $('#sm-controls'), interval: 3600,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        const sql = `SELECT ${s.fn} FROM products`;
        $('#sm-sql').innerHTML = highlightSql(sql);
        $('#sm-table').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>name</th><th>price</th><th>released</th></tr></thead><tbody>${
          rows.map((r) => `<tr class="${s.cls(r)}"><td>${escapeHtml(r.name)}</td><td>${r.price}</td><td>${formatValue(r.released)}</td></tr>`).join('')
        }</tbody></table></div>`;
        $('#sm-value').innerHTML = `<div class="big-value">${escapeHtml(s.fn)} = <b>${formatValue(execute(db, sql).rows[0][0])}</b> <span style="font-family:var(--sans);font-size:.85rem;color:var(--muted)">one row, one value</span></div>`;
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 3b · Summarise a selection
 * ------------------------------------------------------------------ */
(function summarise() {
  const fns = ['COUNT(*)', 'COUNT(released)', 'MIN(price)', 'MAX(price)', 'SUM(price)', 'AVG(price)'];
  const cats = ['(all products)', 'Gifts', 'Home', 'Kitchen', 'Toys'];
  $('#su-fn').innerHTML = fns.map((f) => `<option>${f}</option>`).join('');
  $('#su-cat').innerHTML = cats.map((c) => `<option>${c}</option>`).join('');
  function run() {
    const f = $('#su-fn').value; const c = $('#su-cat').value;
    const where = c.startsWith('(') ? '' : ` WHERE category = ${sqlText(c)}`;
    const sql = `SELECT ${f} FROM products${where}`;
    $('#su-sql').innerHTML = highlightSql(sql);
    const v = execute(db, sql).rows[0][0];
    const rowsIn = execute(db, `SELECT name FROM products${where}`).rows.length;
    let note = `${rowsIn} row${rowsIn === 1 ? '' : 's'} went in; one value came out.`;
    if (!rowsIn) note = f.startsWith('COUNT') ? 'No product is in Toys. Counting nothing gives 0.' : 'No product is in Toys. There is nothing to find a minimum, maximum, total or average of, so the answer is NULL.';
    $('#su-out').innerHTML = `<div class="big-value">${escapeHtml(f)} = <b>${formatValue(v)}</b></div><p class="result-meta">${note}</p>`;
  }
  $('#su-fn').addEventListener('change', run);
  $('#su-cat').addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 4a · Grouping animation
 * ------------------------------------------------------------------ */
(function groupScene() {
  const cats = ['Gifts', 'Home', 'Kitchen'];
  const sql = 'SELECT category, COUNT(*), MAX(price) FROM products GROUP BY category';
  const res = execute(db, sql);
  const chip = (p, i) => `<span class="chipx" style="animation-delay:${i * 60}ms">${escapeHtml(p.name)}</span>`;
  const draw = (mode) => {
    if (mode === 'loose') return `<div class="loose">${products.rows.map((p) => `<span class="chipx">${escapeHtml(p.name)} <span style="color:var(--muted)">· ${p.category}</span></span>`).join('')}</div>`;
    if (mode === 'result') return renderTable(res.columns, res.rows) + '<div class="result-meta">9 rows went in, 3 came out: one per category</div>';
    return `<div class="buckets">${cats.map((c) => {
      const members = products.rows.filter((p) => p.category === c);
      const row = res.rows.find((r) => r[0] === c);
      return `<div class="bucket"><h6>${c}</h6>${members.map(chip).join('')}${mode === 'sum' ? `<div class="sum">COUNT(*) = ${row[1]} · MAX(price) = ${row[2]}</div>` : ''}</div>`;
    }).join('')}</div>`;
  };
  const steps = [
    { mode: 'loose', caption: 'Nine products, each with a category.' },
    { mode: 'piles', caption: '<b>GROUP BY category</b> sorts them into piles: one pile for each different category.' },
    { mode: 'sum', caption: 'The summary functions now work <b>per pile</b>: COUNT(*) and MAX(price) for each category.' },
    { mode: 'result', caption: 'Each pile becomes <b>one row</b> of the result: its category and its summaries.' },
  ];
  $('#gp-sql').innerHTML = highlightSql(sql);
  createScene({
    root: $('#gp-stage'), captionEl: $('#gp-caption'), controlsEl: $('#gp-controls'), interval: 3600,
    steps: steps.map((s) => ({ caption: s.caption, onEnter: () => { $('#gp-stage').innerHTML = draw(s.mode); } })),
  });
})();

/* ------------------------------------------------------------------ *
 * 4b · Group builder
 * ------------------------------------------------------------------ */
(function groupBuilder() {
  const fns = ['COUNT(*)', 'MIN(price)', 'MAX(price)', 'SUM(price)', 'AVG(price)'];
  $('#gb-fn').innerHTML = fns.map((f) => `<option>${f}</option>`).join('');
  function run() {
    const by = $('#gb-by').value; const f = $('#gb-fn').value;
    const cols = [by, ...($('#gb-name').checked ? ['name'] : []), f];
    const sql = `SELECT ${cols.join(', ')}\nFROM products\nGROUP BY ${by}${$('#gb-having').checked ? '\nHAVING COUNT(*) > 2' : ''}`;
    $('#gb-sql').innerHTML = highlightSql(sql);
    const r = attempt(sql);
    $('#gb-out').innerHTML = r.ok
      ? renderTable(r.res.columns, r.res.rows) + `<div class="result-meta">${r.res.rows.length} group${r.res.rows.length === 1 ? '' : 's'}${by === 'listed' ? ' · listed is 1 for products in the shop and 0 for the rest' : ''}</div>`
      : errorBox(r.err);
  }
  ['#gb-by', '#gb-fn', '#gb-having', '#gb-name'].forEach((s) => $(s).addEventListener('change', run));
  run();
})();

/* ------------------------------------------------------------------ *
 * 5 · Follow the id
 * ------------------------------------------------------------------ */
(function keys() {
  let picked = 104;
  function draw() {
    const o = orders.rows.find((r) => r.id === picked);
    $('#k-orders').innerHTML = `<div class="table-wrap"><table class="data pick"><thead><tr><th>id</th><th>product_id</th><th>customer</th></tr></thead><tbody>${
      orders.rows.map((r) => `<tr data-id="${r.id}" class="${r.id === picked ? 'current' : ''}" tabindex="0"><td>${r.id}</td><td class="key">${r.product_id}</td><td>${escapeHtml(r.customer)}</td></tr>`).join('')
    }</tbody></table></div>`;
    $('#k-products').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>id</th><th>name</th><th>price</th></tr></thead><tbody>${
      products.rows.map((p) => `<tr class="${p.id === o.product_id ? 'current' : ''}"><td class="${p.id === o.product_id ? 'key' : ''}">${p.id}</td><td>${escapeHtml(p.name)}</td><td>${p.price}</td></tr>`).join('')
    }</tbody></table></div>`;
    const p = products.rows.find((x) => x.id === o.product_id);
    $('#k-line').innerHTML = `Order <b>${o.id}</b> has <code>product_id = ${o.product_id}</code> → the product with <code>id = ${p.id}</code> is <b>${escapeHtml(p.name)}</b> (${p.price}). So ${escapeHtml(o.customer)} ordered a ${escapeHtml(p.name)}.`;
  }
  const pick = (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) { picked = Number(tr.dataset.id); draw(); } };
  $('#k-orders').addEventListener('click', pick);
  $('#k-orders').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
  draw();
})();

/* ------------------------------------------------------------------ *
 * 6a · Join animation
 * ------------------------------------------------------------------ */
(function joinScene() {
  const sql = 'SELECT orders.id, customer, name FROM orders JOIN products ON orders.product_id = products.id';
  const all = execute(db, sql).rows;
  const ordersHtml = (cur) => `<div class="table-wrap"><table class="data"><thead><tr><th>id</th><th>product_id</th><th>customer</th></tr></thead><tbody>${
    orders.rows.map((r, i) => `<tr class="${i === cur ? 'current' : ''}"><td>${r.id}</td><td class="${i === cur ? 'key' : ''}">${r.product_id}</td><td>${escapeHtml(r.customer)}</td></tr>`).join('')
  }</tbody></table></div>`;
  const productsHtml = (pid) => `<div class="table-wrap"><table class="data"><thead><tr><th>id</th><th>name</th></tr></thead><tbody>${
    products.rows.map((p) => `<tr class="${p.id === pid ? 'current' : ''}"><td class="${p.id === pid ? 'key' : ''}">${p.id}</td><td>${escapeHtml(p.name)}</td></tr>`).join('')
  }</tbody></table></div>`;
  const resultHtml = (n) => (n ? `<div class="table-wrap"><table class="data"><thead><tr><th>id</th><th>customer</th><th>name</th></tr></thead><tbody>${
    all.slice(0, n).map((r, i) => `<tr class="${i === n - 1 ? 'fresh' : ''}">${r.map((v) => `<td>${formatValue(v)}</td>`).join('')}</tr>`).join('')
  }</tbody></table></div>` : '<p class="result-meta">(empty so far)</p>');
  const steps = [
    { cur: -1, n: 0, caption: 'Two tables. The ON condition says how they link: an order\'s <b>product_id</b> must equal a product\'s <b>id</b>.' },
    ...[0, 1, 2].map((i) => ({ cur: i, n: i + 1, caption: `Order <b>${orders.rows[i].id}</b> has product_id <b>${orders.rows[i].product_id}</b>, so it is glued to the product with id ${orders.rows[i].product_id}: <b>${escapeHtml(all[i][2])}</b>. Together they make one result row.` })),
    { cur: -1, n: all.length, caption: `Every order finds its product: <b>${all.length} result rows</b>, each holding columns from both tables.` },
  ];
  $('#jn-sql').innerHTML = highlightSql(sql);
  createScene({
    root: $('#jn-result'), captionEl: $('#jn-caption'), controlsEl: $('#jn-controls'), interval: 3600,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        $('#jn-orders').innerHTML = ordersHtml(s.cur);
        $('#jn-products').innerHTML = productsHtml(s.cur >= 0 ? orders.rows[s.cur].product_id : null);
        $('#jn-result').innerHTML = resultHtml(s.n);
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 6b · Join builder
 * ------------------------------------------------------------------ */
(function joinBuilder() {
  const cols = ['p.name', 'p.price', 'o.id', 'o.customer', 'o.quantity'];
  const on = new Set(['p.name', 'o.customer']);
  let type = 'JOIN';
  $('#jb-cols').innerHTML = `<span style="color:var(--muted);font-size:.9rem">Columns:</span>${cols.map((c) => `<label style="font-family:var(--mono)"><input type="checkbox" data-c="${c}"${on.has(c) ? ' checked' : ''}> ${c}</label>`).join('')}`;
  function run() {
    const list = cols.filter((c) => on.has(c));
    if (!list.length) { $('#jb-sql').textContent = ''; $('#jb-out').innerHTML = '<p class="result-meta">Tick at least one column.</p>'; return; }
    const sql = `SELECT ${list.join(', ')}\nFROM products p\n${type} orders o ON o.product_id = p.id`;
    $('#jb-sql').innerHTML = highlightSql(sql);
    const r = execute(db, sql);
    const nulls = r.rows.filter((row) => row.some((v) => v === null)).length;
    $('#jb-out').innerHTML = renderTable(r.columns, r.rows) + `<div class="result-meta">${r.rows.length} rows${
      type === 'JOIN' ? ' · products nobody ordered are left out' : ` · ${nulls ? `${nulls} products had no order, so their order columns are NULL` : 'every product kept'}`
    }${on.has('p.name') ? ' · Rubber Duck appears twice: it was ordered twice' : ''}</div>`;
  }
  $('#jb-cols').addEventListener('change', (e) => { const c = e.target.dataset.c; if (!c) return; if (e.target.checked) on.add(c); else on.delete(c); run(); });
  $('#jb-type').addEventListener('click', (e) => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    type = b.dataset.t;
    $('#jb-type').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 7 · One page, three queries
 * ------------------------------------------------------------------ */
(function website() {
  const words = ['', 'Duck', 'Box', 'Tea', 'Game'];
  const customers = [...new Set(orders.rows.map((o) => o.customer))];
  let word = ''; let who = 'Ben';
  function run() {
    const q1 = `SELECT name, price FROM products WHERE listed = 1 AND name LIKE ${sqlText(`%${word}%`)}`;
    const q2 = 'SELECT category, COUNT(*) FROM products WHERE listed = 1 GROUP BY category';
    const q3 = `SELECT o.id, p.name FROM orders o JOIN products p ON o.product_id = p.id WHERE o.customer = ${sqlText(who)}`;
    $('#ws-q1').innerHTML = highlightSql(q1);
    $('#ws-q2').innerHTML = highlightSql(q2);
    $('#ws-q3').innerHTML = highlightSql(q3);
    $('#ws-url').textContent = `shop.example/?search=${encodeURIComponent(word)}&user=${who.toLowerCase()}`;
    const found = execute(db, q1).rows; const cats = execute(db, q2).rows; const mine = execute(db, q3).rows;
    $('#ws-page').innerHTML = `
      <div style="font-size:.8rem;color:#64748b;margin-bottom:.3rem">Signed in as <b>${escapeHtml(who)}</b> · switch: ${customers.map((c) => `<button type="button" data-who="${c}" style="font-size:.75rem;padding:.05rem .4rem;background:${c === who ? '#0f766e' : '#fff'};color:${c === who ? '#fff' : '#0f172a'};border:1px solid #cbd5e1">${c}</button>`).join(' ')}</div>
      <div class="mini-search">🔍 ${words.map((w) => `<button type="button" data-w="${w}" class="${w === word ? 'on' : ''}">${w || '(everything)'}</button>`).join('')}</div>
      <div class="side-cats">${cats.map(([c, n]) => `${c} <b>(${n})</b>`).join(' · ')}</div>
      <div class="products">${found.map(([n, p]) => `<div class="product"><b>${escapeHtml(n)}</b><span>$${p}</span></div>`).join('') || '<p style="font-size:.85rem;color:#64748b">No products found.</p>'}</div>
      <h5 style="margin-top:.9rem">📦 Your orders</h5>
      <ul style="margin:0;padding-left:1.1rem;font-size:.85rem">${mine.map(([id, n]) => `<li>Order ${id}: ${escapeHtml(n)}</li>`).join('')}</ul>`;
  }
  $('#ws-page').addEventListener('click', (e) => {
    const w = e.target.closest('[data-w]'); const c = e.target.closest('[data-who]');
    if (w) { word = w.dataset.w; run(); }
    if (c) { who = c.dataset.who; run(); }
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 8 · Playground
 * ------------------------------------------------------------------ */
mountPlayground({
  db,
  editor: $('#pg-editor'),
  output: $('#pg-output'),
  examplesEl: $('#pg-examples'),
  runBtn: $('#pg-run'),
  clearBtn: $('#pg-clear'),
  examples: [
    { label: 'Contains “o”', sql: "SELECT name FROM products WHERE name LIKE '%o%'" },
    { label: 'Two categories', sql: "SELECT name, category FROM products WHERE category IN ('Home', 'Kitchen')" },
    { label: 'Ordered products', sql: 'SELECT name FROM products WHERE id IN (SELECT product_id FROM orders)' },
    { label: 'All summaries', sql: 'SELECT COUNT(*), MIN(price), MAX(price), AVG(price) FROM products' },
    { label: 'Per category', sql: 'SELECT category, COUNT(*), AVG(price) FROM products GROUP BY category' },
    { label: 'HAVING', sql: 'SELECT category, COUNT(*) FROM products GROUP BY category HAVING COUNT(*) > 2' },
    { label: 'Orders + products', sql: 'SELECT o.id, o.customer, p.name FROM orders o JOIN products p ON o.product_id = p.id' },
    { label: 'Orders per product', sql: 'SELECT p.name, COUNT(o.id) FROM products p LEFT JOIN orders o ON o.product_id = p.id GROUP BY p.name ORDER BY 2 DESC' },
    { label: 'Ambiguous id', sql: 'SELECT id FROM orders JOIN products ON orders.product_id = products.id' },
  ],
});

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'Which product name does <code>LIKE \'%Box\'</code> match?',
    options: [
      { text: 'Puzzle Box', correct: true, feedback: '% swallows "Puzzle ", and the name ends with Box exactly.' },
      { text: 'Boxing Gloves', correct: false, feedback: 'The pattern ends with Box, so the name must end there too. Boxing Gloves would need \'Box%\'.' },
      { text: 'Puzzle Box Deluxe', correct: false, feedback: 'Nothing is allowed after Box: there\'s no % at the end of the pattern.' },
      { text: 'puzzle box', correct: false, feedback: 'In the practice database capitals matter, so box doesn\'t match Box.' },
    ],
  },
  {
    prompt: 'What does <code>_</code> mean in a LIKE pattern?',
    options: [
      { text: 'Exactly one character, any character', correct: true, feedback: 'So \'_ea%\' matches Tea Infuser: one character, then "ea", then anything.' },
      { text: 'Any number of characters', correct: false, feedback: "That's %. The underscore always stands for exactly one." },
      { text: 'A space', correct: false, feedback: 'It can match a space, but also any other single character.' },
      { text: 'Nothing: it\'s just an underscore', correct: false, feedback: 'Inside a LIKE pattern, _ is a wildcard.' },
    ],
  },
  {
    prompt: 'Nine products, and one has a NULL release date. What does this give back?',
    code: 'SELECT COUNT(released) FROM products',
    options: [
      { text: '8', correct: true, feedback: 'COUNT(column) skips NULLs. COUNT(*) would give 9.' },
      { text: '9', correct: false, feedback: "That's COUNT(*), which counts every row. COUNT(released) skips the NULL." },
      { text: 'Nine rows, one per product', correct: false, feedback: 'A summary function turns many rows into one value: a single row comes back.' },
      { text: 'NULL', correct: false, feedback: 'COUNT never gives NULL. It counts the values that exist.' },
    ],
  },
  {
    prompt: 'What happens with this query?',
    code: 'SELECT category, name, COUNT(*)\nFROM products GROUP BY category',
    options: [
      { text: 'An error: name is neither grouped nor summarised', correct: true, feedback: 'Each group becomes one row, and a group of gifts holds several names. Add name to GROUP BY, or drop it.' },
      { text: 'One row per product', correct: false, feedback: 'GROUP BY category makes one row per category, which is exactly why name has nowhere to go.' },
      { text: 'One row per category, showing the first name', correct: false, feedback: 'Strict databases such as PostgreSQL refuse rather than pick a name for you.' },
      { text: 'The names are joined together', correct: false, feedback: 'Nothing joins them automatically. The query is refused.' },
    ],
  },
  {
    prompt: 'Four products have never been ordered. How do they appear here?',
    code: 'SELECT p.name, o.id FROM products p\nLEFT JOIN orders o ON o.product_id = p.id',
    options: [
      { text: 'Once each, with NULL in the o.id column', correct: true, feedback: 'LEFT JOIN keeps every product and fills in NULL where no order matches.' },
      { text: 'They don\'t appear at all', correct: false, feedback: "That's a plain JOIN (INNER JOIN). LEFT JOIN keeps every row of the first table." },
      { text: 'They cause an error', correct: false, feedback: 'A missing partner is normal. LEFT JOIN simply fills in NULLs.' },
      { text: 'They are matched to the nearest order', correct: false, feedback: 'Rows are only glued when the ON condition is true. There is no "nearest".' },
    ],
  },
], { pick: 2 });

initPageChrome();
