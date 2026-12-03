// Module 3 · Sorting and trimming results: page wiring.
import { execute, highlightSql, escapeHtml, SqlError } from './sql-engine.js';
import { shopDb2 } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { mountPlayground } from './playground.js';
import { createMotionTable } from './motion-table.js';
import { initPageChrome, wait } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const db = shopDb2;
const products = db.tables.products.rows;

// Run a query and turn the result into motion-table rows keyed by the source row,
// so the same product keeps the same element between updates.
function keyedRows(sql, extra = () => '') {
  const r = execute(db, sql);
  return { res: r, rows: r.rows.map((cells, i) => ({ key: `p${r.rowIndexes[i]}`, cells, cls: extra(r.rowIndexes[i]) })) };
}

function errorBox(err) {
  return `<div class="error-box"><b>The database couldn't run that.</b><br>${escapeHtml(err.message)}${err.hint ? `<br><span style="color:var(--muted)">${escapeHtml(err.hint)}</span>` : ''}</div>`;
}

/* ------------------------------------------------------------------ *
 * 1 · ORDER BY animation
 * ------------------------------------------------------------------ */
(function orderByScene() {
  const table = createMotionTable($('#ob-table'));
  const duck = products.findIndex((p) => p.name === 'Rubber Duck');
  const base = 'SELECT name, category, price FROM products';
  const states = [
    { order: '', sortCol: -1, caption: 'Here are the products with <b>no ORDER BY</b>. They come back in whatever order the database finds quickest. The <span style="color:var(--accent)">highlighted</span> row is the Rubber Duck: keep an eye on it.' },
    { order: ' ORDER BY price', sortCol: 2, caption: '<code>ORDER BY price</code>: cheapest first. The Rubber Duck moves to near the top, but it\'s the same row with the same values.' },
    { order: ' ORDER BY price DESC', sortCol: 2, caption: '<code>ORDER BY price DESC</code>: the same sort, flipped. Most expensive first, so the Rubber Duck sinks.' },
    { order: ' ORDER BY name', sortCol: 0, caption: '<code>ORDER BY name</code>: text sorts in dictionary order, A to Z.' },
    { order: ' ORDER BY category', sortCol: 1, caption: '<code>ORDER BY category</code>: notice the <b>ties</b>. Several rows share a category, so what decides their order inside each group? The next section answers that.' },
  ];
  const steps = states.map((s) => ({
    caption: s.caption,
    onEnter: () => {
      const sql = base + s.order;
      $('#ob-sql').innerHTML = highlightSql(sql);
      const { rows } = keyedRows(sql, (i) => (i === duck ? 'hl' : ''));
      table.update(['name', 'category', 'price'], rows, { headCls: [0, 1, 2].map((i) => (i === s.sortCol ? 'sort-col' : '')) });
    },
  }));
  createScene({ root: $('#ob-table'), captionEl: $('#ob-caption'), controlsEl: $('#ob-controls'), steps, interval: 3400 });
})();

/* ------------------------------------------------------------------ *
 * 2 · Click-to-sort table with a "then by" key
 * ------------------------------------------------------------------ */
(function directions() {
  const cols = ['name', 'category', 'price', 'released'];
  const state = { key: 'category', dir: 'ASC', then: '', thenDir: 'ASC' };
  const host = $('#dir-table');
  const table = createMotionTable(host);
  const thenSel = $('#dir-then');
  const thenDirSel = $('#dir-then-dir');

  function drawThenOptions() {
    const keep = state.then;
    thenSel.innerHTML = '<option value="">(nothing)</option>' + cols.filter((c) => c !== state.key).map((c) => `<option ${c === keep ? 'selected' : ''}>${c}</option>`).join('');
    if (keep === state.key) state.then = '';
  }

  function run() {
    let order = `${state.key} ${state.dir}`;
    if (state.then) order += `, ${state.then} ${state.thenDir}`;
    const sql = `SELECT ${cols.join(', ')} FROM products ORDER BY ${order}`;
    $('#dir-sql').innerHTML = highlightSql(sql);
    const { rows } = keyedRows(sql);
    const heads = cols.map((c) => {
      const arrow = c === state.key ? (state.dir === 'ASC' ? '▲' : '▼') : c === state.then ? `<small style="opacity:.7">${state.thenDir === 'ASC' ? '▲' : '▼'}2</small>` : '';
      return `<button type="button" class="th-btn" data-col="${c}" aria-label="Sort by ${c}">${c} <span aria-hidden="true">${arrow}</span></button>`;
    });
    table.update(heads, rows, { headCls: cols.map((c) => (c === state.key ? 'sort-col' : '')) });
    const tied = state.key === 'category' || state.key === 'price' ? 'Rows with the same ' + state.key + ' are tied' : '';
    $('#dir-meta').innerHTML = state.key === 'category'
      ? (state.then ? `Within each category, rows are ordered by <b>${state.then}</b> ${state.thenDir === 'DESC' ? '(largest first)' : '(smallest first)'}.` : 'Rows in the same category are <b>tied</b>. Pick a “then by” column to decide their order.')
      : (tied ? `${tied}.` : 'Every value in this column is different, so there are no ties to settle.');
  }

  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-col]');
    if (!b) return;
    const c = b.dataset.col;
    if (state.key === c) state.dir = state.dir === 'ASC' ? 'DESC' : 'ASC';
    else { state.key = c; state.dir = 'ASC'; }
    drawThenOptions();
    run();
    host.querySelector(`[data-col="${c}"]`).focus();
  });
  thenSel.addEventListener('change', () => { state.then = thenSel.value; run(); });
  thenDirSel.addEventListener('change', () => { state.thenDir = thenDirSel.value; run(); });
  drawThenOptions();
  run();
})();

/* ------------------------------------------------------------------ *
 * 3 · ORDER BY position number
 * ------------------------------------------------------------------ */
(function positions() {
  const all = ['name', 'category', 'price', 'released'];
  let picked = ['name', 'price', 'category'];
  let n = 2;
  const table = createMotionTable($('#pos-table'));
  const colsEl = $('#pos-cols');

  function drawChecks() {
    colsEl.innerHTML = '<span style="color:var(--muted);font-size:.9rem">SELECT list (in the order you tick):</span>' +
      all.map((c) => `<label style="font-family:var(--mono)"><input type="checkbox" value="${c}" ${picked.includes(c) ? 'checked' : ''}> ${c}</label>`).join('');
  }

  function run() {
    $('#pos-n').textContent = n;
    const msg = $('#pos-msg');
    if (!picked.length) {
      $('#pos-sql').innerHTML = '<span class="bad">Tick at least one column.</span>';
      return;
    }
    const sql = `SELECT ${picked.join(', ')} FROM products ORDER BY ${n}`;
    $('#pos-sql').innerHTML = highlightSql(sql);
    const heads = picked.map((c, i) => `<span class="pos-badge">${i + 1}</span>${c}`);
    try {
      const { rows } = keyedRows(sql);
      table.update(heads, rows, { headCls: picked.map((_c, i) => (i === n - 1 ? 'target sort-col' : '')) });
      msg.innerHTML = `<span class="good">✔</span> <code>ORDER BY ${n}</code> → column ${n} of your SELECT list → <b>${picked[n - 1]}</b>.`;
    } catch (err) {
      if (!(err instanceof SqlError)) throw err;
      const { rows } = keyedRows(`SELECT ${picked.join(', ')} FROM products`, () => 'cut');
      table.update(heads, rows, { headCls: picked.map(() => '') });
      msg.innerHTML = errorBox(err);
    }
  }

  colsEl.addEventListener('change', (e) => {
    const c = e.target.value;
    if (e.target.checked) picked.push(c); else picked = picked.filter((x) => x !== c);
    run();
  });
  $('#pos-minus').addEventListener('click', () => { if (n > 0) { n--; run(); } });
  $('#pos-plus').addEventListener('click', () => { if (n < 9) { n++; run(); } });
  drawChecks();
  run();
})();

/* ------------------------------------------------------------------ *
 * 4 · LIMIT slider
 * ------------------------------------------------------------------ */
(function limit() {
  const table = createMotionTable($('#lim-table'));
  const slider = $('#lim-n');
  const sortBox = $('#lim-sort');
  function run() {
    const n = Number(slider.value);
    $('#lim-out').textContent = n;
    const order = sortBox.checked ? ' ORDER BY price' : '';
    $('#lim-sql').innerHTML = highlightSql(`SELECT name, price FROM products${order} LIMIT ${n}`);
    const { rows } = keyedRows(`SELECT name, price FROM products${order}`);
    rows.forEach((r, i) => { r.cls = i < n ? 'hl' : 'cut'; });
    table.update(['name', 'price'], rows, { headCls: ['', sortBox.checked ? 'sort-col' : ''] });
    const kept = Math.min(n, rows.length);
    $('#lim-meta').innerHTML = `${kept} row${kept === 1 ? '' : 's'} returned · ${rows.length - kept} cut (struck out)${sortBox.checked ? '' : ' · <span class="tip">without ORDER BY, these are just whichever rows came first, not the cheapest</span>'}`;
  }
  slider.addEventListener('input', run);
  sortBox.addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 5 · DISTINCT merge
 * ------------------------------------------------------------------ */
(function distinct() {
  const table = createMotionTable($('#dis-table'));
  const on = $('#dis-on');
  function run() {
    const opt = document.querySelector('input[name="dis-cols"]:checked').value;
    const [cols, from] = opt === 'orders' ? ['customer', 'orders'] : [opt, 'products'];
    const sqlShown = `SELECT ${on.checked ? 'DISTINCT ' : ''}${cols} FROM ${from}`;
    $('#dis-sql').innerHTML = highlightSql(sqlShown);
    const r = execute(db, `SELECT ${cols} FROM ${from}`);
    const firstPos = new Map();
    let slot = 0;
    const rows = r.rows.map((cells, i) => {
      const k = JSON.stringify(cells);
      const key = `${opt}-${r.rowIndexes[i]}`;
      if (!on.checked) return { key, cells, pos: i };
      if (!firstPos.has(k)) { firstPos.set(k, slot); return { key, cells, pos: slot++ }; }
      return { key, cells, pos: firstPos.get(k), cls: 'gone merge' };
    });
    table.update(r.columns, rows, { slots: on.checked ? slot : r.rows.length });
    const distinctCount = new Set(r.rows.map((x) => JSON.stringify(x))).size;
    $('#dis-meta').textContent = on.checked
      ? `${distinctCount} rows: each different combination once (${r.rows.length - distinctCount} copies merged away)`
      : `${r.rows.length} rows, one per row of the ${from} table. Repeats included.`;
  }
  on.addEventListener('change', run);
  document.querySelectorAll('input[name="dis-cols"]').forEach((el) => el.addEventListener('change', run));
  run();
})();

/* ------------------------------------------------------------------ *
 * 6 · Working-order pipeline animation
 * ------------------------------------------------------------------ */
(function pipeline() {
  const table = createMotionTable($('#pipe-table'));
  const parts = {
    select: 'SELECT name, price',
    from: 'FROM products',
    where: 'WHERE listed = 1',
    order: 'ORDER BY price DESC',
    limit: 'LIMIT 3',
  };
  const sqlEl = $('#pipe-sql');
  sqlEl.innerHTML = Object.entries(parts).map(([k, v]) => `<span class="q-part" data-part="${k}">${highlightSql(v)}</span>`).join(' ');
  const flow = [...document.querySelectorAll('#pipe-flow li')];
  const flowKeys = ['from', 'where', 'select', 'order', 'limit'];

  const wide = ['name', 'category', 'price', 'listed'];
  const allRows = (cols) => products.map((p, i) => ({ key: `p${i}`, cells: cols.map((c) => p[c]) }));
  const listedOnly = (cols) => {
    let slot = 0;
    return products.map((p, i) => (p.listed === 1
      ? { key: `p${i}`, cells: cols.map((c) => p[c]), pos: slot++ }
      : { key: `p${i}`, cells: cols.map((c) => p[c]), pos: i, cls: 'gone' }));
  };
  const sorted = (cutFrom, removeCut) => {
    const r = execute(db, 'SELECT name, price FROM products WHERE listed = 1 ORDER BY price DESC');
    const rows = r.rows.map((cells, i) => ({
      key: `p${r.rowIndexes[i]}`, cells, pos: i,
      cls: i >= cutFrom ? (removeCut ? 'gone' : 'cut') : (cutFrom < 99 ? 'hl' : ''),
    }));
    products.forEach((p, i) => { if (p.listed !== 1) rows.push({ key: `p${i}`, cells: [p.name, p.price], pos: 0, cls: 'gone' }); });
    return { rows, slots: removeCut ? cutFrom : r.rows.length };
  };
  const listedCount = products.filter((p) => p.listed === 1).length;

  const states = [
    { active: -1, caption: 'You <b>write</b> SELECT first. But the database <b>works</b> in a different order, shown in the numbered list above. Step through to watch.', draw: () => table.update(wide, []) },
    { active: 0, caption: `<b>1. FROM</b>: start with the whole <code>products</code> table. ${products.length} rows.`, draw: () => table.update(wide, allRows(wide)) },
    { active: 1, caption: `<b>2. WHERE</b>: check every row. The ${products.length - listedCount} unlisted products fail <code>listed = 1</code> and drop out. ${listedCount} rows left.`, draw: () => table.update(wide, listedOnly(wide), { slots: listedCount }) },
    { active: 2, caption: '<b>3. SELECT</b>: now keep only the columns asked for, <code>name</code> and <code>price</code>. (DISTINCT would run here too.)', draw: () => table.update(['name', 'price'], listedOnly(['name', 'price']), { slots: listedCount }) },
    { active: 3, caption: '<b>4. ORDER BY</b>: sort what\'s left, most expensive first.', draw: () => { const s = sorted(99, false); table.update(['name', 'price'], s.rows, { slots: s.slots, headCls: ['', 'sort-col'] }); } },
    { active: 4, caption: '<b>5. LIMIT</b>: last of all, keep the first 3 rows and cut the rest.', draw: () => { const s = sorted(3, false); table.update(['name', 'price'], s.rows, { slots: s.slots, headCls: ['', 'sort-col'] }); } },
    { active: 5, caption: 'The answer: <b>the 3 most expensive listed products</b>. Because LIMIT ran last, it cut a list that was already filtered and sorted.', draw: () => { const s = sorted(3, true); table.update(['name', 'price'], s.rows, { slots: s.slots }); } },
  ];
  const steps = states.map((s) => ({
    caption: s.caption,
    onEnter: () => {
      flow.forEach((li, i) => { li.classList.toggle('active', i === s.active); li.classList.toggle('done', i < s.active || s.active === 5); });
      sqlEl.querySelectorAll('.q-part').forEach((el) => el.classList.toggle('active', flowKeys[s.active] === el.dataset.part));
      s.draw();
    },
  }));
  createScene({ root: $('#pipe-table'), captionEl: $('#pipe-caption'), controlsEl: $('#pipe-controls'), steps, interval: 3400 });
})();

/* ------------------------------------------------------------------ *
 * 7 · Sortable shop
 * ------------------------------------------------------------------ */
(function shop() {
  const sortSel = $('#w-sort');
  const top = $('#w-top');
  const slot = (v) => `<span class="slot filled">${escapeHtml(v)}</span>`;
  let ticket = 0;
  async function run() {
    const me = ++ticket;
    const [col, dir] = sortSel.value.split('|');
    const url = $('#w-url');
    url.innerHTML = `shop.example/products?sort=<mark>${col}</mark>&amp;order=<mark>${dir}</mark>${top.checked ? '&amp;top=<mark>3</mark>' : ''}`;
    url.classList.add('flash');
    $('#w-received').innerHTML = `sort = <span class="str">${col}</span><br>order = <span class="str">${dir}</span>${top.checked ? '<br>top = <span class="str">3</span>' : ''}`;
    $('#w-template').innerHTML = `<span class="kw">SELECT</span> name, price <span class="kw">FROM</span> products <span class="kw">WHERE</span> listed = <span class="num">1</span> <span class="kw">ORDER BY</span> ${slot(col)} ${slot(dir.toUpperCase())}${top.checked ? ` <span class="kw">LIMIT</span> ${slot('3')}` : ''}`;
    await wait(500);
    if (me !== ticket) return;
    url.classList.remove('flash');
    const r = execute(db, `SELECT name, price FROM products WHERE listed = 1 ORDER BY ${col} ${dir}${top.checked ? ' LIMIT 3' : ''}`);
    $('#w-products').innerHTML = r.rows.map(([name, price], i) => `<div class="product" style="animation-delay:${i * 70}ms"><b>${escapeHtml(name)}</b><span>$${Number(price).toFixed(2)}</span></div>`).join('');
  }
  sortSel.addEventListener('change', run);
  top.addEventListener('change', run);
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
    { label: 'Cheapest first', sql: 'SELECT name, price FROM products ORDER BY price' },
    { label: 'Top 3 priciest', sql: 'SELECT name, price FROM products ORDER BY price DESC LIMIT 3' },
    { label: 'Category, then price', sql: 'SELECT name, category, price FROM products ORDER BY category, price DESC' },
    { label: 'Sort by position', sql: 'SELECT name, price FROM products ORDER BY 2' },
    { label: 'Position too big', sql: 'SELECT name, price FROM products ORDER BY 3' },
    { label: 'Each category once', sql: 'SELECT DISTINCT category FROM products' },
    { label: 'Latest order', sql: 'SELECT customer, order_date FROM orders ORDER BY order_date DESC LIMIT 1' },
  ],
});

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'Which column does this query sort by?',
    code: 'SELECT name, price, category FROM products ORDER BY 2',
    options: [
      { text: '<code>price</code>', correct: true, feedback: '2 means the second column of the SELECT list: name is 1, price is 2.' },
      { text: '<code>category</code>', correct: false, feedback: 'The table\'s second column is category, but the number counts the SELECT list, not the table.' },
      { text: '<code>name</code>', correct: false, feedback: 'name is position 1 in this SELECT list.' },
      { text: 'None: it sorts by the number 2 itself', correct: false, feedback: 'A plain number after ORDER BY is read as a column position.' },
    ],
  },
  {
    prompt: 'What happens when this query runs?',
    code: 'SELECT name, price FROM products ORDER BY 3',
    options: [
      { text: 'An error: there is no third column in the SELECT list', correct: true, feedback: 'The SELECT list has two columns, so position 3 points at nothing.' },
      { text: 'It sorts by the table\'s third column, category', correct: false, feedback: 'Positions count the SELECT list, which only has name and price.' },
      { text: 'It ignores the ORDER BY and returns the rows unsorted', correct: false, feedback: 'The database doesn\'t skip it quietly. It refuses to run the query.' },
      { text: 'It returns only 3 rows', correct: false, feedback: 'That would be LIMIT 3. ORDER BY never removes rows.' },
    ],
  },
  {
    prompt: 'What does this return?',
    code: 'SELECT name FROM products ORDER BY price DESC LIMIT 1',
    options: [
      { text: 'The name of the most expensive product', correct: true, feedback: 'DESC puts the highest price first, and LIMIT 1 keeps only that row.' },
      { text: 'The name of the cheapest product', correct: false, feedback: 'That needs ASC (or no direction). DESC means largest first.' },
      { text: 'The first product in the table', correct: false, feedback: 'ORDER BY runs before LIMIT, so the first row is the priciest, not the first stored.' },
      { text: 'An error, because price isn\'t in the SELECT list', correct: false, feedback: 'You can sort by any column of the table, even one you don\'t display.' },
    ],
  },
  {
    prompt: 'Nine products fall into three categories: Gifts, Home and Kitchen. How many rows does this return?',
    code: 'SELECT DISTINCT category FROM products',
    options: [
      { text: '3', correct: true, feedback: 'DISTINCT keeps each different category once.' },
      { text: '9', correct: false, feedback: 'That\'s without DISTINCT: one row per product.' },
      { text: '1', correct: false, feedback: 'DISTINCT removes copies, not different values.' },
      { text: 'It depends on ORDER BY', correct: false, feedback: 'Sorting only changes the order. DISTINCT decides the count.' },
    ],
  },
  {
    prompt: 'What does this return?',
    code: "SELECT name FROM products WHERE category = 'Home' ORDER BY price LIMIT 1",
    options: [
      { text: 'The cheapest product in the Home category', correct: true, feedback: 'WHERE runs first (only Home items), then ORDER BY, then LIMIT keeps the first.' },
      { text: 'The cheapest product overall, if it\'s in Home', correct: false, feedback: 'WHERE filters before anything is sorted or cut, so only Home items take part.' },
      { text: 'Any one Home product', correct: false, feedback: 'ORDER BY price makes the first row the cheapest one.' },
      { text: 'Nothing: LIMIT can\'t be used with WHERE', correct: false, feedback: 'They work together fine. They just run at different stages.' },
    ],
  },
], { pick: 2 });

initPageChrome();
