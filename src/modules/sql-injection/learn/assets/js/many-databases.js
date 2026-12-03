// Module 7 · One language, many databases: page wiring.
import { execute, renderTable, highlightSql, escapeHtml, formatValue, SqlError, DIALECTS } from './sql-engine.js';
import { shopDb4 } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { mountPlayground } from './playground.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const { products, orders, archive } = shopDb4.tables;
const ORDER = ['oracle', 'mysql', 'postgresql', 'mssql'];
const dbFor = (dialect) => ({ tables: { products, orders, archive }, dialect });
const DBS = Object.fromEntries(ORDER.map((d) => [d, dbFor(d)]));

function tryRun(d, sql) {
  try { return { ok: true, res: execute(DBS[d], sql) }; } catch (err) { if (!(err instanceof SqlError)) throw err; return { ok: false, err }; }
}

// A small summary of a result: up to 3 values per card.
function mini(res) {
  if (!res.rows.length) return '<div class="mini"><div style="color:var(--muted)">(no rows)</div></div>';
  const lines = res.rows.slice(0, 3).map((r) => `<div>${r.map(formatValue).join(' · ')}</div>`).join('');
  return `<div class="mini">${lines}${res.rows.length > 3 ? `<div style="color:var(--muted)">… ${res.rows.length - 3} more</div>` : ''}</div>`;
}

// Cards showing what each database made of one query.
function renderCards(host, sql, { pending = false } = {}) {
  host.innerHTML = ORDER.map((d) => {
    if (pending) return `<div class="db-card ${d} wait"><div class="db-name">${DIALECTS[d]}</div><div class="verdict-line">…</div></div>`;
    const r = tryRun(d, sql);
    if (r.ok) {
      return `<div class="db-card ${d} ok pop"><div class="db-name">${DIALECTS[d]}</div><div class="verdict-line">✔ ${r.res.rows.length} row${r.res.rows.length === 1 ? '' : 's'}</div>${mini(r.res)}</div>`;
    }
    const real = r.err.hint && r.err.hint.startsWith('A real') ? r.err.hint.replace(/^A real [A-Za-z ]+? database says: /, '') : '';
    return `<div class="db-card ${d} err pop"><div class="db-name">${DIALECTS[d]}</div><div class="verdict-line">✘ error</div><div class="why">${escapeHtml(r.err.message)}</div>${real ? `<div class="real">${escapeHtml(real)}</div>` : (r.err.hint ? `<div class="why">${escapeHtml(r.err.hint)}</div>` : '')}</div>`;
  }).join('');
}

/* ------------------------------------------------------------------ *
 * 1 · One query, four databases
 * ------------------------------------------------------------------ */
(function many() {
  const qs = [
    { sql: 'SELECT name FROM products WHERE price < 6', caption: 'Plain SELECT, FROM and WHERE: standard SQL. All four databases give exactly the same answer.' },
    { sql: 'SELECT name FROM products ORDER BY price LIMIT 2', caption: '<b>LIMIT</b> isn\'t universal. MySQL and PostgreSQL accept it; Oracle and SQL Server each have their own spelling and refuse.' },
    { sql: "SELECT name || '!' FROM products WHERE id = 1", caption: 'Joining text with <b>||</b>: Oracle and PostgreSQL join. SQL Server refuses. MySQL reads || as <b>OR</b> and quietly answers <b>0</b>: a different answer, with no error.' },
    { sql: "SELECT 'hello'", caption: 'A fixed value with no table: fine almost everywhere, but <b>Oracle</b> insists on a FROM (section 3).' },
  ];
  let timer;
  const steps = qs.map((q) => ({
    caption: q.caption,
    onEnter: () => {
      $('#m-sql').innerHTML = highlightSql(q.sql);
      renderCards($('#m-grid'), q.sql, { pending: true });
      clearTimeout(timer);
      timer = setTimeout(() => renderCards($('#m-grid'), q.sql), 450);
    },
  }));
  createScene({ root: $('#m-grid'), captionEl: $('#m-caption'), controlsEl: $('#m-controls'), steps, interval: 4200 });
})();

/* ------------------------------------------------------------------ *
 * 2 · Four-way runner
 * ------------------------------------------------------------------ */
(function compare() {
  const picks = [
    "SELECT 'x'",
    "SELECT 'x' FROM dual",
    'SELECT name FROM products ORDER BY price LIMIT 2',
    'SELECT name FROM products ORDER BY price FETCH FIRST 2 ROWS ONLY',
    'SELECT TOP 2 name FROM products ORDER BY price',
    "SELECT name || '!' FROM products WHERE id = 1",
    "SELECT name + '!' FROM products WHERE id = 1",
    "SELECT CONCAT(name, '!') FROM products WHERE id = 1",
    'SELECT LENGTH(name) FROM products WHERE id = 1',
    'SELECT LEN(name) FROM products WHERE id = 1',
    "SELECT name FROM products WHERE category = 'gifts'",
    'SELECT price / 0 FROM products WHERE id = 1',
  ];
  const input = $('#c-input');
  $('#c-picks').innerHTML = picks.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="false">${escapeHtml(s)}</button>`).join('');
  const run = () => renderCards($('#c-grid'), input.value.trim());
  $('#c-picks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    input.value = picks[Number(b.dataset.i)];
    $('#c-picks').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  $('#c-run').addEventListener('click', run);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
  run();
})();

/* ------------------------------------------------------------------ *
 * 3 · dual (Oracle)
 * ------------------------------------------------------------------ */
(function dual() {
  const show = (sql, note = '') => {
    $('#du-sql').innerHTML = highlightSql(sql);
    const r = tryRun('oracle', sql);
    $('#du-out').innerHTML = r.ok
      ? renderTable(r.res.columns, r.res.rows) + `<div class="result-meta">${r.res.rows.length} row${r.res.rows.length === 1 ? '' : 's'}${note}</div>`
      : `<div class="error-box"><b>Oracle refused.</b><br>${escapeHtml(r.err.message)}<br><span style="color:var(--muted)">${escapeHtml(r.err.hint)}</span></div>`;
  };
  const steps = [
    { caption: 'Asking Oracle for a fixed value with no table: it <b>refuses</b>. Every Oracle SELECT needs a FROM.', run: () => show("SELECT 'hello'") },
    { caption: 'Using an ordinary table works, but you get one answer <b>per row</b>: nine hellos, because products has nine rows.', run: () => show("SELECT 'hello' FROM products", ' · one per product') },
    { caption: 'This is <b>dual</b>: one column called DUMMY, and exactly one row.', run: () => show('SELECT * FROM dual') },
    { caption: 'So <code>FROM dual</code> gives exactly <b>one</b> answer. Any fixed values or calculations work this way.', run: () => show("SELECT 'hello', 2 + 3 FROM dual") },
  ];
  createScene({ root: $('#du-out'), captionEl: $('#du-caption'), controlsEl: $('#du-controls'), interval: 3600, steps: steps.map((s) => ({ caption: s.caption, onEnter: s.run })) });
})();

/* ------------------------------------------------------------------ *
 * 4 · Comment tester
 * ------------------------------------------------------------------ */
(function comments() {
  const styles = ['(none)', '-- note', '--note', '# note', '/* note */'];
  let cur = '-- note';
  $('#cm-seg').innerHTML = styles.map((s) => `<button type="button" data-c="${escapeHtml(s)}" aria-pressed="${s === cur}" style="font-family:var(--mono);white-space:pre">${escapeHtml(s)}</button>`).join('');
  const notes = {
    '(none)': 'No note: every database reads the same query.',
    '-- note': 'A space follows --, so all four databases skip the note.',
    '--note': 'No space after --. MySQL reads it as “minus, minus note” and goes looking for a column called note. The others skip it.',
    '# note': 'Only MySQL treats # as the start of a note. The other three stop at a character they don\'t know.',
    '/* note */': 'Every database skips a note wrapped in /* and */.',
  };
  function run() {
    const sql = `SELECT name FROM products WHERE id = 1${cur === '(none)' ? '' : ` ${cur}`}`;
    $('#cm-sql').innerHTML = highlightSql(sql);
    $('#cm-note').textContent = notes[cur];
    renderCards($('#cm-grid'), sql);
  }
  $('#cm-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    cur = b.dataset.c;
    $('#cm-seg').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 5 · The mystery database
 * ------------------------------------------------------------------ */
(function mystery() {
  const probes = ["SELECT 'x'", "SELECT 'x' FROM dual", 'SELECT version()', 'SELECT @@version', 'SELECT banner FROM v$version', "SELECT 'x' # note"];
  let secret = null; let guessed = false;
  $('#v-picks').innerHTML = probes.map((s, i) => `<button type="button" data-i="${i}">${escapeHtml(s)}</button>`).join('');
  $('#v-guess').innerHTML = ORDER.map((d) => `<button type="button" data-g="${d}">${DIALECTS[d]}</button>`).join('');
  function fresh() {
    const others = ORDER.filter((d) => d !== secret);
    secret = others[Math.floor(Math.random() * others.length)];
    guessed = false;
    $('#v-badge').textContent = '❓ Mystery database';
    $('#v-out').innerHTML = '<p class="result-meta">Pick a query above to send it to the mystery database.</p>';
    $('#v-feedback').textContent = '';
    $('#v-picks').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', 'false'));
  }
  $('#v-picks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    $('#v-picks').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    const sql = probes[Number(b.dataset.i)];
    const r = tryRun(secret, sql);
    // Hide the product's name, or the error would give the game away. Real error
    // wording (codes, phrasing) stays: recognising it is a fair clue.
    const names = new RegExp(Object.values(DIALECTS).join('|'), 'g');
    const hide = (s) => (guessed ? s : s.replace(names, 'this database').replace(/^this/, 'This'));
    const real = r.ok ? '' : (r.err.hint || '').match(/^A real [A-Za-z ]+? database says: (.*)$/)?.[1] || '';
    const hint = guessed ? r.err?.hint : real && `It says: ${real}`;
    $('#v-out').innerHTML = `<div class="live-sql">${highlightSql(sql)}</div>${r.ok
      ? renderTable(r.res.columns, r.res.rows)
      : `<div class="error-box"><b>Error.</b><br>${escapeHtml(hide(r.err.message))}${hint ? `<br><span style="color:var(--muted)">${escapeHtml(hint)}</span>` : ''}</div>`}`;
  });
  $('#v-guess').addEventListener('click', (e) => {
    const b = e.target.closest('[data-g]'); if (!b) return;
    if (b.dataset.g === secret) {
      guessed = true;
      $('#v-badge').textContent = `✔ It was ${DIALECTS[secret]}`;
      $('#v-feedback').textContent = `Right! It's ${DIALECTS[secret]}. Press “New mystery” to play again.`;
    } else {
      $('#v-feedback').textContent = `Not ${DIALECTS[b.dataset.g]}. Try another query that only one database understands.`;
    }
  });
  $('#v-new').addEventListener('click', fresh);
  fresh();
})();

/* ------------------------------------------------------------------ *
 * 6a · Catalogue animation (PostgreSQL)
 * ------------------------------------------------------------------ */
(function catalogScene() {
  const pg = DBS.postgresql;
  const cards = (lit, litCols) => Object.entries(pg.tables).map(([n, t]) => `<div class="tcard ${lit.includes(n) ? 'lit' : ''} ${litCols === n ? 'lit-cols' : ''}"><b>${n}</b>${t.columns.map((c) => `<span>${c.name}</span>`).join('')}</div>`).join('');
  const table = (sql, sysFrom = Infinity) => {
    const r = execute(pg, sql);
    return `<div class="table-wrap"><table class="data"><thead><tr>${r.columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>${
      r.rows.map((row, i) => `<tr class="fresh ${i >= sysFrom ? 'sys' : ''}" style="animation-delay:${i * 90}ms">${row.map((v) => `<td>${formatValue(v)}</td>`).join('')}</tr>`).join('')
    }</tbody></table></div>`;
  };
  const q1 = "SELECT table_schema, table_name FROM information_schema.tables WHERE table_schema = 'public'";
  const q2 = 'SELECT table_schema, table_name FROM information_schema.tables';
  const q3 = "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'archive'";
  const steps = [
    { caption: 'The shop has three tables, each with its own columns. Where does the database keep that list?', lit: [], cols: null, sql: '', out: '' },
    { caption: 'In <b>information_schema.tables</b>: <b>one row per table</b>. The shop\'s tables are in the schema called public.', lit: ['products', 'orders', 'archive'], cols: null, sql: q1, out: () => table(q1) },
    { caption: 'Without the WHERE, the database\'s <b>own</b> built-in tables show up too (in grey), including the catalogue itself.', lit: ['products', 'orders', 'archive'], cols: null, sql: q2, out: () => table(q2, 3) },
    { caption: '<b>information_schema.columns</b> has <b>one row per column</b>. Here are the archive table\'s four columns and the kind of value each holds.', lit: ['archive'], cols: 'archive', sql: q3, out: () => table(q3) },
  ];
  createScene({
    root: $('#ct-cards'), captionEl: $('#ct-caption'), controlsEl: $('#ct-controls'), interval: 4200,
    steps: steps.map((s) => ({
      caption: s.caption,
      onEnter: () => {
        $('#ct-cards').innerHTML = cards(s.lit, s.cols);
        $('#ct-sql').innerHTML = s.sql ? highlightSql(s.sql) : '<span style="color:var(--muted)">(no query yet)</span>';
        $('#ct-out').innerHTML = typeof s.out === 'function' ? s.out() : s.out;
      },
    })),
  });
})();

/* ------------------------------------------------------------------ *
 * 6b · Catalogue explorer
 * ------------------------------------------------------------------ */
(function explorer() {
  let d = 'postgresql'; let picked = 'archive';
  const small = $('#ex-small');
  $('#ex-tabs').innerHTML = ORDER.map((x) => `<button type="button" role="tab" data-d="${x}" aria-selected="${x === d}">${DIALECTS[x]}</button>`).join('');
  const queries = () => {
    if (d === 'oracle') {
      return {
        list: "SELECT table_name FROM all_tables WHERE owner = 'SHOP'",
        cols: (t) => `SELECT column_name, data_type FROM all_tab_columns WHERE table_name = '${t}'`,
      };
    }
    const schema = { postgresql: 'public', mysql: 'shop', mssql: 'dbo' }[d];
    return {
      list: `SELECT table_name FROM information_schema.tables WHERE table_schema = '${schema}'`,
      cols: (t) => `SELECT column_name, data_type FROM information_schema.columns WHERE table_name = '${t}'`,
    };
  };
  function showCols() {
    // The learner's own spelling: capitals for Oracle unless they ask for small letters.
    const name = small.checked ? picked.toLowerCase() : (d === 'oracle' ? picked.toUpperCase() : picked);
    const sql = queries().cols(name);
    $('#ex-sql2').innerHTML = highlightSql(sql);
    const r = execute(DBS[d], sql);
    let note = `${r.rows.length} column${r.rows.length === 1 ? '' : 's'}`;
    if (!r.rows.length && d === 'oracle') note = 'No rows: Oracle stores names in capitals, so \'' + name + '\' matches nothing. Untick “small letters”.';
    else if (small.checked && ['mysql', 'mssql'].includes(d)) note += ' · capitals don\'t matter here: MySQL and SQL Server usually ignore them when comparing text';
    $('#ex-cols').innerHTML = renderTable(r.columns, r.rows) + `<div class="result-meta">${note}</div>`;
  }
  function run() {
    const q = queries();
    $('#ex-sql1').innerHTML = highlightSql(q.list);
    const r = execute(DBS[d], q.list);
    $('#ex-tables').innerHTML = `${r.columns.map((c) => `<span class="sub-label" style="margin:0 .4rem 0 0">${escapeHtml(c)}:</span>`).join('')}${r.rows.map(([t]) => `<button type="button" data-t="${escapeHtml(t)}" aria-pressed="${t.toLowerCase() === picked.toLowerCase()}">${escapeHtml(t)}</button>`).join('')}`;
    showCols();
  }
  $('#ex-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { d = b.dataset.d; $('#ex-tabs').querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); run(); } });
  $('#ex-tables').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { picked = b.dataset.t; run(); } });
  small.addEventListener('change', showCols);
  run();
})();

/* ------------------------------------------------------------------ *
 * 7 · Same shop, different database
 * ------------------------------------------------------------------ */
(function website() {
  let d = 'mysql';
  const fix = $('#ws-fix');
  const spelled = {
    mysql: 'SELECT name, price FROM products ORDER BY price LIMIT 3',
    postgresql: 'SELECT name, price FROM products ORDER BY price LIMIT 3',
    oracle: 'SELECT name, price FROM products ORDER BY price FETCH FIRST 3 ROWS ONLY',
    mssql: 'SELECT TOP 3 name, price FROM products ORDER BY price',
  };
  $('#ws-tabs').innerHTML = ORDER.map((x) => `<button type="button" role="tab" data-d="${x}" aria-selected="${x === d}">${DIALECTS[x]}</button>`).join('');
  function run() {
    const sql = fix.checked ? spelled[d] : spelled.mysql; // the developer first wrote it for MySQL
    $('#ws-sql').innerHTML = highlightSql(sql);
    const r = tryRun(d, sql);
    if (r.ok) {
      $('#ws-rows').innerHTML = renderTable(r.res.columns, r.res.rows);
      $('#ws-page').innerHTML = `<h5>💸 Our 3 cheapest products</h5><div class="products">${r.res.rows.map(([n, p]) => `<div class="product"><b>${escapeHtml(n)}</b><span>$${p}</span></div>`).join('')}</div><p style="font-size:.75rem;color:#64748b;margin-top:.8rem">Running on ${DIALECTS[d]}</p>`;
    } else {
      $('#ws-rows').innerHTML = `<div class="error-box"><b>The database stopped with an error.</b><br>${escapeHtml(r.err.message)}<br><span style="color:var(--muted)">${escapeHtml(r.err.hint)}</span></div>`;
      $('#ws-page').innerHTML = '<div class="err-page general"><div class="big">😕</div><b>Something went wrong.</b><br>This page couldn\'t load.</div>';
    }
  }
  $('#ws-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { d = b.dataset.d; $('#ws-tabs').querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b))); run(); } });
  fix.addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 8 · Playground with a choice of database
 * ------------------------------------------------------------------ */
const pgDb = dbFor('postgresql');
const pg = mountPlayground({
  db: pgDb,
  editor: $('#pg-editor'),
  output: $('#pg-output'),
  examplesEl: $('#pg-examples'),
  runBtn: $('#pg-run'),
  clearBtn: $('#pg-clear'),
  examples: [
    { label: 'Version (PG, MySQL)', sql: 'SELECT version()' },
    { label: '@@version', sql: 'SELECT @@version' },
    { label: 'Oracle version', sql: 'SELECT banner FROM v$version' },
    { label: 'dual', sql: "SELECT 'hello' FROM dual" },
    { label: 'List tables', sql: 'SELECT table_schema, table_name FROM information_schema.tables' },
    { label: 'List columns', sql: "SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_name = 'orders'" },
    { label: 'Oracle tables', sql: 'SELECT owner, table_name FROM all_tables' },
    { label: 'Oracle columns', sql: "SELECT column_name, data_type FROM all_tab_columns WHERE table_name = 'ORDERS'" },
    { label: 'First 2 rows', sql: 'SELECT name FROM products ORDER BY price LIMIT 2' },
  ],
});
$('#pg-tabs').innerHTML = ORDER.map((x) => `<button type="button" role="tab" data-d="${x}" aria-selected="${x === pgDb.dialect}">${DIALECTS[x]}</button>`).join('');
$('#pg-tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-d]'); if (!b) return;
  pgDb.dialect = b.dataset.d;
  $('#pg-tabs').querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
  pg.run();
});

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'What happens when you run this on <strong>Oracle</strong>?',
    code: "SELECT 'hello'",
    options: [
      { text: "An error: Oracle needs a FROM, such as <code>FROM dual</code>", correct: true, feedback: "Every Oracle SELECT needs a FROM. SELECT 'hello' FROM dual gives one hello." },
      { text: 'It gives back hello', correct: false, feedback: "That's what PostgreSQL, MySQL and SQL Server do. Oracle insists on a FROM." },
      { text: 'It gives back hello once for every table', correct: false, feedback: 'A fixed value is repeated once per row of the table after FROM, and here there is no FROM at all.' },
      { text: 'It gives back NULL', correct: false, feedback: 'Oracle refuses to run it, so nothing comes back, not even NULL.' },
    ],
  },
  {
    prompt: 'In PostgreSQL, MySQL or SQL Server, where do you find the list of tables?',
    options: [
      { text: '<code>information_schema.tables</code>', correct: true, feedback: 'One row per table. information_schema.columns lists the columns.' },
      { text: '<code>all_tables</code>', correct: false, feedback: "That's Oracle's catalogue. The other three use information_schema." },
      { text: '<code>dual</code>', correct: false, feedback: 'dual is a one-row helper table for fixed values. It lists nothing.' },
      { text: '<code>@@version</code>', correct: false, feedback: '@@version is the version text, not a list of tables.' },
    ],
  },
  {
    prompt: 'On <strong>Oracle</strong>, what does this give back?',
    code: "SELECT column_name FROM all_tab_columns\nWHERE table_name = 'archive'",
    options: [
      { text: 'No rows', correct: true, feedback: "Oracle stores names in capitals: the table is listed as 'ARCHIVE', so 'archive' matches nothing." },
      { text: "The archive table's column names", correct: false, feedback: "It would, with WHERE table_name = 'ARCHIVE'. Oracle stores names in capitals." },
      { text: 'An error: all_tab_columns does not exist', correct: false, feedback: "all_tab_columns is Oracle's own column list. It exists; the WHERE just matches nothing." },
      { text: 'An error: Oracle needs FROM dual', correct: false, feedback: 'This query already has a FROM: all_tab_columns.' },
    ],
  },
  {
    prompt: 'Which query keeps the 3 cheapest products on <strong>SQL Server</strong>?',
    options: [
      { text: '<code>SELECT TOP 3 name FROM products ORDER BY price</code>', correct: true, feedback: 'SQL Server writes TOP n straight after SELECT.' },
      { text: '<code>SELECT name FROM products ORDER BY price LIMIT 3</code>', correct: false, feedback: 'LIMIT is MySQL and PostgreSQL. SQL Server reports a syntax error.' },
      { text: '<code>SELECT name FROM products ORDER BY price FETCH FIRST 3</code>', correct: false, feedback: 'FETCH FIRST is Oracle and PostgreSQL style, and it needs ROWS ONLY at the end.' },
      { text: '<code>SELECT FIRST 3 name FROM products ORDER BY price</code>', correct: false, feedback: "None of the four spells it like that. SQL Server's word is TOP." },
    ],
  },
  {
    prompt: 'What does this give back on <strong>MySQL</strong>?',
    code: "SELECT 'a' || 'b'",
    options: [
      { text: '0', correct: true, feedback: 'In MySQL, || usually means OR. Neither text counts as true, so the answer is 0. Use CONCAT to join text.' },
      { text: "<code>'ab'</code>", correct: false, feedback: "That's Oracle and PostgreSQL. MySQL reads || as OR." },
      { text: 'An error', correct: false, feedback: "MySQL doesn't complain. It answers something you might not expect, which is worse." },
      { text: "<code>'a'</code>", correct: false, feedback: "|| doesn't pick one side. In MySQL it's OR, giving 1 or 0." },
    ],
  },
], { pick: 2 });

initPageChrome();
