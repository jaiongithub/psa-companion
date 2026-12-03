// Module 6 · Questions inside questions: page wiring.
import { execute, renderTable, highlightSql, escapeHtml, formatValue, SqlError } from './sql-engine.js';
import { shopDb4 } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { mountPlayground } from './playground.js';
import { initPageChrome, wait } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const db = shopDb4;

// Error text with every "quoted" part highlighted, so the repeated value stands out.
const quoted = (msg) => escapeHtml(msg).replace(/&quot;(.*?)&quot;/g, '<mark class="quoted">"$1"</mark>');
function errorBox(err) {
  return `<div class="error-box"><b>The database stopped with an error.</b><br>${quoted(err.message)}${err.hint ? `<br><span style="color:var(--muted)">${quoted(err.hint)}</span>` : ''}</div>`;
}
const kindOf = (v) => (v === null ? 'null' : typeof v === 'number' ? 'number' : 'text');
const kindBadge = (v) => `<span class="kind-badge ${kindOf(v)}">${{ null: 'NULL', number: 'number', text: 'text' }[kindOf(v)]}</span>`;
const showValue = (v) => (v === null ? '<span class="null">NULL</span>' : typeof v === 'string' ? `<span class="str">'${escapeHtml(v)}'</span>` : `<span class="num">${escapeHtml(v)}</span>`);

// Colour the static CASE listing in the prose.
document.querySelectorAll('pre.case-code:not([id])').forEach((p) => { p.innerHTML = highlightSql(p.textContent); });

/* ------------------------------------------------------------------ *
 * 1a · CASE animation: rows through the rule list
 * ------------------------------------------------------------------ */
(function caseScene() {
  const names = ['Rubber Duck', 'Desk Plant', 'Star Projector', 'Coffee Mug', 'Tea Infuser'];
  const sql = "SELECT name, price, CASE WHEN price < 6 THEN 'budget' WHEN price < 20 THEN 'mid' ELSE 'treat' END FROM products";
  const rows = execute(db, sql).rows;
  const all = names.map((n) => rows.find(([name]) => name === n)); // in the order the captions walk through
  const lines = [
    { code: "WHEN price &lt; 6 THEN 'budget'", test: (p) => p < 6 },
    { code: "WHEN price &lt; 20 THEN 'mid'", test: (p) => p < 20 },
    { code: "ELSE 'treat'", test: () => true, isElse: true },
  ];
  // For a price: which lines were tested true/false, and which never looked at.
  const marksFor = (price) => {
    let done = false;
    return lines.map((l) => {
      if (done) return ['skip', 'not looked at'];
      if (l.test(price)) { done = true; return ['yes', l.isElse ? 'nothing matched → used' : '✔ true → chosen']; }
      return ['no', '✘ false'];
    });
  };
  function draw(current, filled) {
    $('#cs-table').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>name</th><th>price</th><th>band</th></tr></thead><tbody>${
      all.map(([n, p, band], i) => `<tr class="${i === current ? 'current' : ''}"><td>${escapeHtml(n)}</td><td>${p}</td><td>${filled.includes(i) ? `<span class="band ${band}">${band}</span>` : '<span style="color:var(--muted)">…</span>'}</td></tr>`).join('')
    }</tbody></table></div>`;
    const marks = current == null ? lines.map(() => ['', '']) : marksFor(all[current][1]);
    $('#cs-box').innerHTML = `<div class="case-input">${current == null ? 'Waiting for a row…' : `Checking <b>${escapeHtml(all[current][0])}</b>, price <b>${all[current][1]}</b>`}</div>
      <div class="case-head">CASE</div>
      ${lines.map((l, i) => `<div class="case-line ${marks[i][0]}"><code>${l.code}</code><span class="case-mark">${marks[i][1]}</span></div>`).join('')}
      <div class="case-head">END <span style="color:var(--muted);font-weight:400">AS band</span></div>`;
  }
  const steps = [
    { caption: 'The <b>band</b> column will come from the CASE on the right. Each row goes through the rules on its own.', enter: () => draw(null, []) },
    { caption: '<b>Rubber Duck</b> costs 4.99. The first WHEN is true, so the answer is <b>budget</b>. The lines below are never looked at.', enter: () => draw(0, [0]) },
    { caption: '<b>Desk Plant</b> costs 12.5. The first WHEN is false, so the next one is tried: true, so <b>mid</b>.', enter: () => draw(1, [0, 1]) },
    { caption: '<b>Star Projector</b> costs 29.99. Both WHENs are false, so the <b>ELSE</b> value is used: <b>treat</b>.', enter: () => draw(2, [0, 1, 2]) },
    { caption: 'Every row gets its own answer the same way. The CASE gives back <b>one value per row</b>: a new column.', enter: () => draw(null, all.map((_, i) => i)) },
  ];
  createScene({ root: $('#cs-box'), captionEl: $('#cs-caption'), controlsEl: $('#cs-controls'), steps: steps.map((s) => ({ caption: s.caption, onEnter: s.enter })), interval: 3600 });
})();

/* ------------------------------------------------------------------ *
 * 1b · Price bands builder
 * ------------------------------------------------------------------ */
(function bands() {
  const low = $('#b-low'); const high = $('#b-high'); const withElse = $('#b-else'); const swap = $('#b-swap');
  function run() {
    $('#b-low-out').textContent = low.value;
    $('#b-high-out').textContent = high.value;
    const w = [`  WHEN price < ${low.value} THEN 'budget'`, `  WHEN price < ${high.value} THEN 'mid'`];
    if (swap.checked) w.reverse();
    const caseSql = ['CASE', ...w, ...(withElse.checked ? ["  ELSE 'treat'"] : []), 'END AS band'].join('\n');
    const sql = `SELECT name, price,\n${caseSql}\nFROM products`;
    $('#b-sql').innerHTML = highlightSql(sql);
    const r = execute(db, sql);
    $('#b-out').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>name</th><th>price</th><th>band</th></tr></thead><tbody>${
      r.rows.map(([n, p, b]) => `<tr><td>${escapeHtml(n)}</td><td>${p}</td><td>${b === null ? '<span class="null">NULL</span>' : `<span class="band ${b}">${b}</span>`}</td></tr>`).join('')
    }</tbody></table></div>`;
    const count = (b) => r.rows.filter((x) => x[2] === b).length;
    const nulls = count(null);
    let meta = `budget ${count('budget')} · mid ${count('mid')} · treat ${count('treat')}${nulls ? ` · NULL ${nulls}` : ''}`;
    if (swap.checked && Number(high.value) > Number(low.value)) meta += ' · The wider “mid” rule now comes first and catches the cheap rows too, so “budget” can never win.';
    else if (nulls) meta += ' · With no ELSE, rows that match no WHEN get NULL.';
    $('#b-meta').textContent = meta;
  }
  [low, high].forEach((el) => el.addEventListener('input', run));
  [withElse, swap].forEach((el) => el.addEventListener('change', run));
  run();
})();

/* ------------------------------------------------------------------ *
 * 2 · Which branch runs?
 * ------------------------------------------------------------------ */
(function branches() {
  const conds = ['1 = 1', '1 = 2', "LENGTH('duck') = 4", "SUBSTRING('pancakes', 1, 1) = 'z'", 'NULL = NULL'];
  const values = ['1', '0', '1/0'];
  const fill = (sel, opts, v) => { sel.innerHTML = opts.map((o) => `<option${o === v ? ' selected' : ''}>${escapeHtml(o)}</option>`).join(''); };
  fill($('#br-cond'), conds, '1 = 2');
  fill($('#br-then'), values, '1/0');
  fill($('#br-else'), values, '0');
  function run() {
    const cond = $('#br-cond').value; const thenV = $('#br-then').value; const elseV = $('#br-else').value;
    const sql = `SELECT CASE WHEN ${cond} THEN ${thenV} ELSE ${elseV} END`;
    $('#br-sql').innerHTML = highlightSql(sql);
    const verdict = execute(db, `SELECT CASE WHEN ${cond} THEN 't' WHEN NOT (${cond}) THEN 'f' ELSE 'u' END`).rows[0][0];
    const word = { t: 'true', f: 'false', u: 'unknown (NULL)' }[verdict];
    let result; let failed = false;
    try { result = execute(db, sql).rows[0][0]; } catch (err) { if (!(err instanceof SqlError)) throw err; result = err; failed = true; }
    const lane = (tag, v, chosen) => `<div class="br-lane ${chosen ? `chosen${failed ? ' boom' : ''}` : 'skipped'}"><span class="br-tag">${tag}</span><code>${escapeHtml(v)}</code><span class="br-note">${
      chosen ? (failed ? 'chosen: worked out, and it failed' : 'chosen: this value is worked out') : 'skipped: never worked out'
    }</span></div>`;
    $('#br-diagram').innerHTML = `<div class="br-cond">WHEN <code>${escapeHtml(cond)}</code> is <span class="v ${verdict}">${word}</span>${verdict === 'u' ? ', which doesn\'t count as true' : ''}</div>
      <div class="br-lanes">${lane('THEN', thenV, verdict === 't')}${lane('ELSE', elseV, verdict !== 't')}</div>`;
    $('#br-out').innerHTML = failed ? errorBox(result)
      : `<div class="formula">Result: ${showValue(result)}${[thenV, elseV].includes('1/0') ? '<div style="font-family:var(--sans);font-size:.88rem;color:var(--muted);margin-top:.3rem">The 1/0 was in the skipped branch, so it never ran.</div>' : ''}</div>`;
  }
  ['#br-cond', '#br-then', '#br-else'].forEach((s) => $(s).addEventListener('change', run));
  run();
})();

/* ------------------------------------------------------------------ *
 * 3 · Subquery animation
 * ------------------------------------------------------------------ */
(function subScene() {
  const inner = "SELECT price FROM archive WHERE name = 'Pet Rock'";
  const outerHead = 'SELECT name, price FROM products WHERE price > ';
  const innerRes = execute(db, inner);
  const value = innerRes.rows[0][0];
  const outer = execute(db, `${outerHead}${value}`);
  const q = (cls, body) => `${highlightSql(outerHead)}<span class="inner ${cls}">${body}</span>`;
  const steps = [
    { caption: 'The outer query needs a <b>number</b> to compare prices with. In its place sits a whole query, in brackets.', html: q('', `(${highlightSql(inner)})`), res: '' },
    { caption: '<b>Step 1:</b> the inner query runs first, on the <b>archive</b> table. It finds one row and one column: <b>9.99</b>.', html: q('active', `(${highlightSql(inner)})`), res: `<div class="sub-label">The inner query gives back</div>${renderTable(innerRes.columns, innerRes.rows)}` },
    { caption: '<b>Step 2:</b> that answer takes the place of the brackets. The outer query now reads <code>WHERE price &gt; 9.99</code>.', html: q('collapsed', String(value)), res: '' },
    { caption: `<b>Step 3:</b> the outer query runs as normal on <b>products</b>: ${outer.rows.length} products cost more than the Pet Rock.`, html: q('collapsed', String(value)), res: `<div class="sub-label">The whole query gives back</div>${renderTable(outer.columns, outer.rows)}` },
  ];
  createScene({
    root: $('#sq-query'), captionEl: $('#sq-caption'), controlsEl: $('#sq-controls'), interval: 3600,
    steps: steps.map((s) => ({ caption: s.caption, onEnter: () => { $('#sq-query').innerHTML = s.html; $('#sq-result').innerHTML = s.res; } })),
  });
})();

/* ------------------------------------------------------------------ *
 * 4 · The one-value rule
 * ------------------------------------------------------------------ */
(function oneValue() {
  const inners = [
    "SELECT price FROM archive WHERE name = 'Pet Rock'",
    "SELECT price FROM archive WHERE name = 'Gold Duck'",
    'SELECT price FROM archive',
    'SELECT price FROM archive ORDER BY price DESC LIMIT 1',
    "SELECT name, price FROM archive WHERE name = 'Pet Rock'",
  ];
  let cur = 0;
  $('#ov-picks').innerHTML = inners.map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cur}">${escapeHtml(s)}</button>`).join('');
  function run() {
    const inner = inners[cur];
    const sql = `SELECT name, price FROM products WHERE price > (${inner})`;
    $('#ov-sql').innerHTML = highlightSql(sql);
    const ir = execute(db, inner);
    const rows = ir.rows.length; const cols = ir.columns.length;
    const shape = `${cols} column${cols === 1 ? '' : 's'} × ${rows} row${rows === 1 ? '' : 's'}`;
    const fit = cols !== 1 ? `<span class="fit bad">${shape}: too many columns, doesn't fit ✘</span>`
      : rows > 1 ? `<span class="fit bad">${shape}: too many rows, doesn't fit ✘</span>`
        : rows === 0 ? `<span class="fit null">${shape}: nothing came back, so the slot holds NULL</span>`
          : `<span class="fit ok">${shape}: one value (${formatValue(ir.rows[0][0])}), fits ✔</span>`;
    $('#ov-inner').innerHTML = renderTable(ir.columns, ir.rows) + fit;
    try {
      const r = execute(db, sql);
      $('#ov-out').innerHTML = renderTable(r.columns, r.rows) + `<div class="result-meta">${r.rows.length} row${r.rows.length === 1 ? '' : 's'}${rows === 0 ? ' · price > NULL is unknown for every row, so nothing is kept' : ''}</div>`;
    } catch (err) {
      if (!(err instanceof SqlError)) throw err;
      $('#ov-out').innerHTML = errorBox(err);
    }
  }
  $('#ov-picks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    cur = Number(b.dataset.i);
    $('#ov-picks').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 5 · CAST converter
 * ------------------------------------------------------------------ */
(function caster() {
  const vals = ["'42'", "' 7 '", "'4.5'", "'Gifts'", "'2023-02-14'", '4.99', '18', 'NULL'];
  const kinds = ['INT', 'NUMERIC', 'TEXT', 'VARCHAR(3)'];
  let v = "'42'"; let k = 'INT';
  $('#ca-vals').innerHTML = vals.map((x) => `<button type="button" class="chip" data-v="${escapeHtml(x)}" aria-pressed="${x === v}" style="font-family:var(--mono);white-space:pre">${escapeHtml(x)}</button>`).join('');
  $('#ca-kinds').innerHTML = kinds.map((x) => `<button type="button" data-k="${x}" aria-pressed="${x === k}">${x}</button>`).join('');
  function run() {
    const sql = `SELECT CAST(${v} AS ${k})`;
    const before = execute(db, `SELECT ${v}`).rows[0][0];
    let html = `<div>${highlightSql(sql)}</div><div style="margin-top:.5rem;font-family:var(--sans);font-size:.9rem;color:var(--muted)">Before: ${showValue(before)}${kindBadge(before)}</div>`;
    try {
      const after = execute(db, sql).rows[0][0];
      html += `<div style="margin-top:.3rem;font-family:var(--sans);font-size:.9rem;color:var(--muted)">After: <span style="font-family:var(--mono);font-size:1.05rem">${showValue(after)}</span>${kindBadge(after)}</div>`;
      const note = before === null ? 'NULL stays NULL, whatever the kind.'
        : typeof before === 'number' && k === 'INT' && !Number.isInteger(before) ? 'A whole number has no decimal part, so 4.99 is rounded to 5.'
          : k === 'VARCHAR(3)' && String(before).length > 3 ? 'VARCHAR(3) keeps only the first 3 characters.'
            : typeof before === 'string' && before !== before.trim() && k !== 'TEXT' && k !== 'VARCHAR(3)' ? 'The spaces around the digits are ignored when reading a number.'
              : '';
      if (note) html += `<div style="margin-top:.3rem;font-family:var(--sans);font-size:.85rem;color:var(--muted)">${note}</div>`;
    } catch (err) {
      if (!(err instanceof SqlError)) throw err;
      html += errorBox(err);
    }
    $('#ca-out').innerHTML = html;
  }
  $('#ca-vals').addEventListener('click', (e) => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    v = b.dataset.v;
    $('#ca-vals').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  $('#ca-kinds').addEventListener('click', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    k = b.dataset.k;
    $('#ca-kinds').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 6 · Error gallery
 * ------------------------------------------------------------------ */
(function gallery() {
  const items = [
    { sql: 'SELEC name FROM products', why: 'SELECT is misspelled, so the database can\'t even read the query. Nothing was looked up and no row was touched.' },
    { sql: "SELECT name FROM products WHERE category = 'Gifts", why: 'The text was opened with a quote but never closed, so the reading step fails (Module 2).' },
    { sql: 'SELECT name FROM toys', why: 'The query reads fine, but there is no table called toys. The message names the missing table.' },
    { sql: 'SELECT nme FROM products', why: 'A misspelled column name. The message names it and lists the real columns.' },
    { sql: 'SELECT name, CAST(category AS INT) FROM products', why: 'This one gets as far as running. The first row\'s category, Gifts, can\'t become a number, and the message repeats that value from the data.' },
    { sql: 'SELECT name, price / 0 FROM products', why: 'Dividing by zero fails while working out the very first row, so the whole query stops.' },
    { sql: 'SELECT name FROM products WHERE price > (SELECT price FROM archive)', why: 'The inner query gives back 4 rows where one value was needed (section 4).' },
    { sql: 'SELECT name, CAST(category AS INT) FROM products WHERE price > 100', why: 'The same failing CAST as before, but no product costs over 100, so it is never worked out. No error, just no rows.' },
  ];
  let cur = 0; let token = 0;
  $('#er-picks').innerHTML = items.map((it, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cur}">${escapeHtml(it.sql)}</button>`).join('');
  const lis = [...document.querySelectorAll('#er-pipe li')];
  async function run() {
    const my = ++token;
    const it = items[cur];
    $('#er-sql').innerHTML = highlightSql(it.sql);
    let res = null; let err = null;
    try { res = execute(db, it.sql); } catch (e) { if (!(e instanceof SqlError)) throw e; err = e; }
    const failAt = err ? ['read', 'check', 'run'].indexOf(err.stage) : -1;
    lis.forEach((li) => { li.className = ''; });
    $('#er-msg').innerHTML = '';
    $('#er-explain').textContent = '';
    for (let i = 0; i < lis.length; i++) {
      lis[i].className = 'active';
      await wait(380);
      if (my !== token) return;
      if (i === failAt) {
        lis[i].className = 'fail';
        lis.slice(i + 1).forEach((li) => { li.className = 'skip'; });
        break;
      }
      lis[i].className = 'done';
    }
    $('#er-msg').innerHTML = err
      ? `<span class="stage-tag ${err.stage}">${err.stage}</span>${errorBox(err)}`
      : `<span class="stage-tag none">no error</span>${renderTable(res.columns, res.rows)}<div class="result-meta">${res.rows.length} rows</div>`;
    $('#er-explain').textContent = it.why;
  }
  $('#er-picks').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]'); if (!b) return;
    cur = Number(b.dataset.i);
    $('#er-picks').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 7 · A product page
 * ------------------------------------------------------------------ */
(function website() {
  const ids = db.tables.products.rows.map((r) => r.id);
  $('#ws-id').innerHTML = ids.map((i) => `<option${i === 1 ? ' selected' : ''}>${i}</option>`).join('');
  let style = 'detailed';
  function run() {
    const id = $('#ws-id').value;
    const col = $('#ws-bug').checked ? 'category' : 'price';
    const sql = `SELECT name, CAST(${col} AS INT), CASE WHEN price < 6 THEN 'Bargain!' ELSE '' END FROM products WHERE id = ${id}`;
    $('#ws-url').textContent = `shop.example/product?id=${id}`;
    $('#ws-sql').innerHTML = highlightSql(sql).replace(`<span class="ident">${col}</span>`, `<span class="ident" style="${col === 'category' ? 'background:rgba(248,113,113,.25);border-radius:4px' : ''}">${col}</span>`);
    try {
      const r = execute(db, sql);
      $('#ws-rows').innerHTML = renderTable(['name', 'CAST(price AS INT)', 'case'], r.rows);
      const [name, about, badge] = r.rows[0];
      $('#ws-page').innerHTML = `<div class="product-card"><span class="pname">${escapeHtml(name)}</span><span class="pprice">about $${about}</span>${badge ? `<span class="badge-bargain">${escapeHtml(badge)}</span>` : ''}<button type="button" tabindex="-1" style="justify-self:start;margin-top:.6rem;background:#0f766e;color:#fff;border-color:#0f766e">Add to basket</button></div>`;
    } catch (err) {
      if (!(err instanceof SqlError)) throw err;
      $('#ws-rows').innerHTML = errorBox(err);
      $('#ws-page').innerHTML = style === 'detailed'
        ? `<div class="err-page detailed"><h6>Database error</h6>${quoted(err.hint.replace(/^.*?: (?=invalid)/, '') || err.message)}<br><br>while running:<br>${escapeHtml(sql)}</div>`
        : '<div class="err-page general"><div class="big">😕</div><b>Something went wrong.</b><br>Please try again later.</div>';
    }
  }
  $('#ws-id').addEventListener('change', run);
  $('#ws-bug').addEventListener('change', run);
  $('#ws-style').addEventListener('click', (e) => {
    const b = e.target.closest('[data-style]'); if (!b) return;
    style = b.dataset.style;
    $('#ws-style').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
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
    { label: 'Price bands', sql: "SELECT name, CASE WHEN price < 6 THEN 'budget' WHEN price < 20 THEN 'mid' ELSE 'treat' END AS band FROM products" },
    { label: 'Fixed condition', sql: "SELECT CASE WHEN 1 = 1 THEN 'yes' ELSE 'no' END" },
    { label: 'Skipped 1/0', sql: 'SELECT CASE WHEN 1 = 2 THEN 1/0 ELSE 0 END' },
    { label: 'Pricier than Pet Rock', sql: "SELECT name, price FROM products WHERE price > (SELECT price FROM archive WHERE name = 'Pet Rock')" },
    { label: 'Too many rows', sql: 'SELECT name FROM products WHERE price > (SELECT price FROM archive)' },
    { label: 'Subquery column', sql: 'SELECT name, (SELECT name FROM archive WHERE id = 1) FROM products' },
    { label: 'CAST works', sql: "SELECT CAST('42' AS INT), CAST(price AS TEXT) FROM products" },
    { label: 'CAST fails', sql: 'SELECT CAST(category AS INT) FROM products' },
    { label: 'Gifts first', sql: "SELECT name, category FROM products ORDER BY CASE WHEN category = 'Gifts' THEN 1 ELSE 2 END" },
  ],
});

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'A product costs 4.99. What does this CASE give back for it?',
    code: "CASE WHEN price < 20 THEN 'mid'\n     WHEN price < 6  THEN 'budget'\n     ELSE 'treat' END",
    options: [
      { text: "<code>'mid'</code>", correct: true, feedback: '4.99 < 20 is true, and it\'s the first WHEN, so it wins. The budget line is never looked at.' },
      { text: "<code>'budget'</code>", correct: false, feedback: 'It would be, if that line came first. The first true WHEN wins, and price < 20 is checked first.' },
      { text: "<code>'treat'</code>", correct: false, feedback: 'ELSE is only used when no WHEN is true. Here the first one is.' },
      { text: 'Two values: mid and budget', correct: false, feedback: 'A CASE always gives back exactly one value per row.' },
    ],
  },
  {
    prompt: 'In the practice database, what does this give back?',
    code: 'SELECT CASE WHEN 1 = 2 THEN 1/0 ELSE 0 END',
    options: [
      { text: '0', correct: true, feedback: '1 = 2 is false, so the ELSE branch is chosen. The 1/0 branch is skipped and never worked out.' },
      { text: 'An error: division by zero', correct: false, feedback: 'Only the chosen branch is worked out, and 1/0 sits in the branch that is skipped.' },
      { text: '1', correct: false, feedback: '1 is the result of 1 = 1, not of this CASE. The ELSE value here is 0.' },
      { text: 'NULL', correct: false, feedback: 'NULL would come back if there were no ELSE. This one has ELSE 0.' },
    ],
  },
  {
    prompt: 'The archive table has 4 rows. What happens here?',
    code: 'SELECT name FROM products\nWHERE price > (SELECT price FROM archive)',
    options: [
      { text: 'An error: the inner query gives back more than one row', correct: true, feedback: 'A subquery standing in for one value may give back at most one row. Four is too many.' },
      { text: 'It compares each price with the first archive price', correct: false, feedback: 'The database won\'t guess which row you meant. It stops instead.' },
      { text: 'It keeps products pricier than all four archive prices', correct: false, feedback: 'That needs a different kind of comparison. With plain >, more than one row is an error.' },
      { text: 'No rows, because the value is NULL', correct: false, feedback: 'NULL is what you get when the inner query gives back no rows. Here it gives back four.' },
    ],
  },
  {
    prompt: 'What happens when this runs?',
    code: "SELECT CAST('Gifts' AS INT)",
    options: [
      { text: 'An error whose message repeats the value Gifts', correct: true, feedback: '"Gifts" can\'t be read as a whole number, so the database stops, and the message quotes the value it couldn\'t change.' },
      { text: 'It gives back 0', correct: false, feedback: 'The practice database (like PostgreSQL) doesn\'t invent a number. It stops with an error.' },
      { text: "It gives back <code>'Gifts'</code> unchanged", correct: false, feedback: 'CAST never quietly gives up. If the change makes no sense, it\'s an error.' },
      { text: 'It gives back 5, the number of letters', correct: false, feedback: 'That would be LENGTH(\'Gifts\'). CAST changes the kind of a value; it doesn\'t measure it.' },
    ],
  },
  {
    prompt: 'No product costs more than 100. What does this give back?',
    code: 'SELECT CAST(category AS INT) FROM products\nWHERE price > 100',
    options: [
      { text: 'No rows, and no error', correct: true, feedback: 'WHERE keeps no rows, so the CAST is never worked out. Errors while running only happen for values that are actually worked out.' },
      { text: 'An error, because Gifts can\'t become a number', correct: false, feedback: 'It would be, for any kept row. But no row passes the WHERE, so the CAST never runs.' },
      { text: 'One row holding NULL', correct: false, feedback: 'When WHERE keeps nothing, you get no rows at all, not a row of NULL.' },
      { text: 'An error, because the query can\'t be read', correct: false, feedback: 'The query is spelled correctly and the names exist. The read and check steps pass.' },
    ],
  },
], { pick: 2 });

initPageChrome();
