// Module 4 · Stacking results together: page wiring.
import { execute, renderTable, highlightSql, escapeHtml, formatValue, SqlError } from './sql-engine.js';
import { shopDb4 } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { mountPlayground } from './playground.js';
import { createMotionTable } from './motion-table.js';
import { initPageChrome, wait } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const db = shopDb4;

const Q_A = "SELECT name, price FROM products WHERE category = 'Gifts'";
const Q_B = 'SELECT name, price FROM archive';
const tag = (part) => (part === 0 ? '<span class="src-tag a">products</span>' : '<span class="src-tag b">archive</span>');
const twoPartSql = (a, b, join = 'UNION', tail = '') => `<div class="q-a" style="padding-left:.6rem">${highlightSql(a)}</div><div style="padding-left:.6rem">${highlightSql(join)}</div><div class="q-b" style="padding-left:.6rem">${highlightSql(b)}</div>${
  tail ? `<div style="padding-left:.6rem;margin-top:.2rem">${highlightSql(tail)} <span style="font-family:var(--sans);font-size:.8rem;color:var(--muted)">← applies to the whole combined list</span></div>` : ''}`;

function errorBox(err) {
  return `<div class="error-box"><b>The database couldn't run that.</b><br>${escapeHtml(err.message)}${err.hint ? `<br><span style="color:var(--muted)">${escapeHtml(err.hint)}</span>` : ''}</div>`;
}

// Turn a UNION ALL result into motion rows; with dedupe, repeats slide into their first twin and vanish.
function stackedRows(result, { dedupe = false } = {}) {
  const first = new Map();
  let slot = 0;
  const rows = result.rows.map((cells, i) => {
    const part = result.rowParts[i];
    const key = `${part}-${result.rowIndexes[i]}`;
    const raw = [...cells.map((v) => formatValue(v)), tag(part)];
    const cls = part === 0 ? 'part-a' : 'part-b';
    const sig = JSON.stringify(cells);
    if (dedupe && first.has(sig)) return { key, cells: [...cells, ''], raw, pos: first.get(sig), cls: `${cls} gone merge` };
    first.set(sig, slot);
    return { key, cells: [...cells, ''], raw, pos: slot++, cls };
  });
  return { rows, slots: slot };
}

/* ------------------------------------------------------------------ *
 * 1 · UNION animation
 * ------------------------------------------------------------------ */
(function unionScene() {
  $('#u-sql').innerHTML = twoPartSql(Q_A, Q_B);
  const table = createMotionTable($('#u-table'));
  const heads = ['name', 'price', '<span style="color:var(--muted);font-weight:400">came from</span>'];
  const all = execute(db, `${Q_A} UNION ALL ${Q_B}`);
  const nA = all.rowParts.filter((p) => p === 0).length;
  const nB = all.rows.length - nA;
  const withRaw = (cells, part) => ({ cells: [...cells, ''], raw: [...cells.map((v) => formatValue(v)), tag(part)] });
  const rowsFor = (stage) => {
    const out = [];
    all.rows.forEach((cells, i) => {
      const part = all.rowParts[i];
      const key = `${part}-${all.rowIndexes[i]}`;
      if (part === 0 && stage >= 1) out.push({ key, ...withRaw(cells, part), pos: i, cls: 'part-a' });
      if (part === 1 && stage >= 2) {
        const j = i - nA;
        const pos = stage === 2 ? nA + 1 + j : nA + j;
        out.push({ key, ...withRaw(cells, part), pos, cls: 'part-b' });
      }
    });
    if (stage === 2) out.push({ key: 'divider', cells: ['', '', ''], raw: ['⬇ UNION ⬇', '', ''], pos: nA, cls: 'divider' });
    if (stage >= 4) {
      // Remove the exact repeat by merging it into its twin and closing the gap.
      const r = stackedRows(all, { dedupe: true });
      return { rows: r.rows, slots: r.slots };
    }
    return { rows: out, slots: stage === 2 ? nA + 1 + nB : stage === 3 ? nA + nB : stage === 1 ? nA : 1 };
  };
  const captions = [
    'Two separate questions: the <span style="color:var(--blue)">first SELECT</span> asks for current gifts, the <span style="color:var(--pink)">second</span> for archived products. <b>UNION</b> sits between them.',
    `The database runs the <span style="color:var(--blue)">first SELECT</span>: ${nA} current gifts.`,
    `It runs the <span style="color:var(--pink)">second SELECT</span> on its own: ${nB} archived products. Two separate results, each with two columns.`,
    `UNION <b>stacks</b> them: the second result goes underneath the first. ${nA + nB} rows, and the headings come from the first SELECT.`,
    'One last step: UNION drops <b>exact repeats</b>. The old Rubber Duck has the same name and price as the current one, so it merges away.',
  ];
  const steps = captions.map((caption, stage) => ({
    caption,
    onEnter: () => { const s = rowsFor(stage); table.update(heads, s.rows, { slots: s.slots }); },
  }));
  createScene({ root: $('#u-table'), captionEl: $('#u-caption'), controlsEl: $('#u-controls'), steps, interval: 3400 });
})();

/* ------------------------------------------------------------------ *
 * Lineup diagram shared by sections 2 and 3
 * ------------------------------------------------------------------ */
const KINDS = { name: 'text', price: 'number', retired: 'number', id: 'number', NULL: 'null', "'Old stock'": 'text', 0: 'number', "'Retired'": 'text', category: 'text' };
const FIRST = [{ label: 'name', kind: 'text' }, { label: 'price', kind: 'number' }];

function lineup(first, second) {
  const n = Math.max(first.length, second.length);
  const kindHtml = (k) => `<span class="kind ${k}">${k === 'null' ? 'NULL: fits any kind' : k}</span>`;
  const status = [];
  for (let i = 0; i < n; i++) {
    const a = first[i]; const b = second[i];
    if (!a || !b) status.push('<span class="bad">✘ missing</span>');
    else if (a.kind !== 'null' && b.kind !== 'null' && a.kind !== b.kind) status.push('<span class="bad">✘ kinds clash</span>');
    else status.push('<span class="good">✔ lines up</span>');
  }
  const cell = (x, i, other) => {
    if (!x) return '<div class="slotc missing">nothing here</div>';
    const o = other[i];
    const cls = !o ? '' : (x.kind !== 'null' && o.kind !== 'null' && x.kind !== o.kind) ? 'clash' : 'ok';
    return `<div class="slotc ${cls}"><span>${escapeHtml(x.label)}</span>${kindHtml(x.kind)}</div>`;
  };
  return `<div class="lineup" style="--n:${n}">
    <div class="lineup-row"><span></span>${status.map((s, i) => `<div class="colstat">column ${i + 1}<br>${s}</div>`).join('')}</div>
    <div class="lineup-row"><span class="q-a" style="padding-left:.4rem">1st SELECT</span>${Array.from({ length: n }, (_, i) => cell(first[i], i, second)).join('')}</div>
    <div class="lineup-row"><span class="q-b" style="padding-left:.4rem">2nd SELECT</span>${Array.from({ length: n }, (_, i) => cell(second[i], i, first)).join('')}</div>
  </div>`;
}

function runUnion(sqlA, sqlB, outEl, sqlEl) {
  const sql = `${sqlA}\nUNION\n${sqlB}`;
  sqlEl.innerHTML = twoPartSql(sqlA, sqlB);
  try {
    const r = execute(db, sql);
    outEl.innerHTML = `<p class="good" style="margin:.2rem 0 .5rem">✔ Both rules hold, so the query runs.</p>${renderTable(r.columns, r.rows)}<div class="result-meta">${r.rows.length} rows</div>`;
  } catch (err) {
    if (!(err instanceof SqlError)) throw err;
    outEl.innerHTML = errorBox(err);
  }
}

/* ------------------------------------------------------------------ *
 * 2 · Rule 1: column count
 * ------------------------------------------------------------------ */
(function countRule() {
  let list = ['name'];
  const options = ['name', 'price', 'retired', 'NULL'];
  const A = "SELECT name, price FROM products WHERE category = 'Home'";
  $('#cnt-add').innerHTML = options.map((o) => `<button type="button" class="chip" data-add="${o}">+ ${o}</button>`).join('');
  function run() {
    $('#cnt-list').innerHTML = list.length
      ? list.map((c, i) => `<span class="builder-item">${escapeHtml(c)}<button type="button" class="chip-x" data-rm="${i}" aria-label="Remove ${c}">×</button></span>`).join('<span>,</span>')
      : '<span style="color:var(--muted)">(no columns yet)</span>';
    $('#cnt-lineup').innerHTML = lineup(FIRST, list.map((c) => ({ label: c, kind: KINDS[c] })));
    if (!list.length) {
      $('#cnt-sql').innerHTML = twoPartSql(A, 'SELECT … FROM archive');
      $('#cnt-out').innerHTML = '<p style="color:var(--muted)">Add a column to the second SELECT.</p>';
      return;
    }
    runUnion(A, `SELECT ${list.join(', ')} FROM archive`, $('#cnt-out'), $('#cnt-sql'));
  }
  $('#cnt-add').addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (b && list.length < 4) { list.push(b.dataset.add); run(); } });
  $('#cnt-list').addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { list.splice(Number(b.dataset.rm), 1); run(); } });
  run();
})();

/* ------------------------------------------------------------------ *
 * 3 · Rule 2: matching kinds
 * ------------------------------------------------------------------ */
(function kindRule() {
  const options = ['name', 'price', 'retired', 'NULL', "'Old stock'", '0'];
  const A = "SELECT name, price FROM products WHERE category = 'Home'";
  const s1 = $('#kind-1'); const s2 = $('#kind-2');
  [s1, s2].forEach((s) => { s.innerHTML = options.map((o) => `<option>${escapeHtml(o)}</option>`).join(''); });
  s1.value = 'name'; s2.value = "'Old stock'";
  function run() {
    const second = [s1.value, s2.value];
    $('#kind-lineup').innerHTML = lineup(FIRST, second.map((c) => ({ label: c, kind: KINDS[c] })));
    runUnion(A, `SELECT ${second.join(', ')} FROM archive`, $('#kind-out'), $('#kind-sql'));
  }
  s1.addEventListener('change', run); s2.addEventListener('change', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 4 · Fillers: NULL and fixed values
 * ------------------------------------------------------------------ */
(function fillers() {
  const A = "SELECT name, price, category FROM products WHERE category = 'Home'";
  const opts = [
    { fill: 'NULL', note: '<span class="good">✔ Runs.</span> NULL has no kind of its own, so it fits the text column. Archived rows show NULL as their category.' },
    { fill: "'Retired'", note: '<span class="good">✔ Runs.</span> A fixed piece of text fits a text column. Every archived row gets the same word, <em>Retired</em>.' },
    { fill: 'retired', note: '<span class="bad">✘ Fails.</span> <code>retired</code> is a real archive column, but it holds years, which are numbers. Column 3 of the first SELECT is text.' },
    { fill: '0', note: '<span class="bad">✘ Fails.</span> A fixed number doesn\'t fit a text column.' },
    { fill: '', note: '<span class="bad">✘ Fails.</span> With no filler at all, the second SELECT is one column short (rule 1).' },
  ];
  $('#fill-opts').innerHTML = opts.map((o, i) => `<button type="button" class="chip" data-f="${i}">${o.fill ? escapeHtml(o.fill) : '(leave it out)'}</button>`).join('');
  function show(i) {
    const o = opts[i];
    const B = `SELECT name, price${o.fill ? `, ${o.fill}` : ''} FROM archive`;
    runUnion(A, B, $('#fill-out'), $('#fill-sql'));
    $('#fill-out').insertAdjacentHTML('afterbegin', `<p style="margin:.2rem 0 .6rem">${o.note}</p>`);
    $('#fill-opts').querySelectorAll('button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === i)));
  }
  $('#fill-opts').addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) show(Number(b.dataset.f)); });
  show(0);
})();

/* ------------------------------------------------------------------ *
 * 5 · UNION vs UNION ALL
 * ------------------------------------------------------------------ */
(function unionAll() {
  const table = createMotionTable($('#all-table'));
  const heads = ['name', 'price', '<span style="color:var(--muted);font-weight:400">came from</span>'];
  const all = execute(db, `${Q_A} UNION ALL ${Q_B}`);
  let keepAll = false;
  function run() {
    $('#all-sql').innerHTML = twoPartSql(Q_A, Q_B, keepAll ? 'UNION ALL' : 'UNION');
    const s = stackedRows(all, { dedupe: !keepAll });
    table.update(heads, s.rows, { slots: s.slots });
    $('#all-meta').textContent = keepAll
      ? `${s.slots} rows: every row from both SELECTs, the repeat included.`
      : `${s.slots} rows: the exact repeat (Rubber Duck, 4.99) appears only once.`;
  }
  $('#all-seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-all]');
    if (!b) return;
    keepAll = b.dataset.all === '1';
    $('#all-seg').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 6 · ORDER BY after UNION
 * ------------------------------------------------------------------ */
(function wholeSort() {
  const table = createMotionTable($('#w-table'));
  const A = "SELECT name AS item, price FROM products WHERE category = 'Gifts'";
  const B = 'SELECT name, price FROM archive';
  const sqlEl = $('#w-sql');
  const states = [
    { tail: '', caption: 'The combined list, not sorted yet. The headings are <code>item</code> and <code>price</code>, taken from the <b>first</b> SELECT, including its <code>AS item</code> label.' },
    { tail: 'ORDER BY price', caption: '<code>ORDER BY price</code> at the end sorts the <b>whole</b> list. Blue and pink rows mix together, cheapest first.' },
    { tail: 'ORDER BY price DESC LIMIT 3', caption: 'The final <code>LIMIT</code> also works on the whole list: the 3 most expensive items, whichever SELECT they came from.' },
    { tail: 'ORDER BY name', caption: '<code>ORDER BY name</code> fails. The combined column is called <code>item</code> (the first SELECT renamed it), so <code>name</code> isn\'t one of its headings. <code>ORDER BY item</code> or <code>ORDER BY 1</code> would work.' },
  ];
  const steps = states.map((s) => ({
    caption: s.caption,
    onEnter: () => {
      sqlEl.innerHTML = twoPartSql(A, B, 'UNION', s.tail);
      try {
        const r = execute(db, `${A} UNION ${B} ${s.tail}`);
        const full = execute(db, `${A} UNION ${B} ${s.tail.replace(/ LIMIT \d+/, '')}`);
        const keep = r.rows.length;
        const rows = full.rows.map((cells, i) => ({
          key: `${full.rowParts[i]}-${full.rowIndexes[i]}`,
          cells: [...cells, ''],
          raw: [...cells.map((v) => formatValue(v)), tag(full.rowParts[i])],
          pos: i,
          cls: `${full.rowParts[i] === 0 ? 'part-a' : 'part-b'}${i >= keep ? ' cut' : ''}`,
        }));
        table.update(['item', 'price', '<span style="color:var(--muted);font-weight:400">came from</span>'], rows, { headCls: ['', s.tail.includes('price') ? 'sort-col' : '', ''] });
      } catch (err) {
        if (!(err instanceof SqlError)) throw err;
        const full = execute(db, `${A} UNION ${B}`);
        table.update(['item', 'price', '<span style="color:var(--muted);font-weight:400">came from</span>'], full.rows.map((cells, i) => ({
          key: `${full.rowParts[i]}-${full.rowIndexes[i]}`, cells: [...cells, ''], raw: [...cells.map((v) => formatValue(v)), tag(full.rowParts[i])], pos: i, cls: 'cut',
        })));
        sqlEl.insertAdjacentHTML('beforeend', `<div class="bad" style="font-family:var(--sans);font-size:.9rem;margin-top:.4rem">✘ ${escapeHtml(err.message)}</div>`);
      }
    },
  }));
  createScene({ root: $('#w-table'), captionEl: $('#w-caption'), controlsEl: $('#w-controls'), steps, interval: 3800 });
})();

/* ------------------------------------------------------------------ *
 * 7 · Shop page with an archive switch
 * ------------------------------------------------------------------ */
(function shop() {
  const cats = ['Gifts', 'Home', 'Kitchen'];
  let cat = 'Gifts';
  const catsEl = $('#s-cats');
  const arch = $('#s-archive');
  catsEl.innerHTML = cats.map((c) => `<button type="button" data-cat="${c}">${c}</button>`).join('');
  const slot = (v) => `<span class="slot filled">${escapeHtml(v)}</span>`;
  let ticket = 0;
  async function run() {
    const me = ++ticket;
    catsEl.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.cat === cat));
    const url = $('#s-url');
    url.innerHTML = `shop.example/products?category=<mark>${cat}</mark>${arch.checked ? '&amp;archive=<mark>yes</mark>' : ''}`;
    $('#s-template').innerHTML = `<span class="kw">SELECT</span> name, price <span class="kw">FROM</span> products <span class="kw">WHERE</span> category = <span style="white-space:nowrap"><span class="str">'</span>${slot(cat)}<span class="str">'</span></span>${arch.checked ? '<br><span class="kw">UNION</span><br><span class="kw">SELECT</span> name, price <span class="kw">FROM</span> archive' : ''}`;
    await wait(400);
    if (me !== ticket) return;
    const r = execute(db, `SELECT name, price FROM products WHERE category = '${cat}'${arch.checked ? ' UNION SELECT name, price FROM archive' : ''}`);
    $('#s-rows').innerHTML = renderTable(['column 1', 'column 2'], r.rows) + `<div class="result-meta">${r.rows.length} rows</div>`;
    $('#s-products').innerHTML = r.rows.map(([title, price], i) => `<div class="product" style="animation-delay:${i * 60}ms"><b>${escapeHtml(title)}</b><span>${price == null ? '—' : `$${Number(price).toFixed(2)}`}</span></div>`).join('');
  }
  catsEl.addEventListener('click', (e) => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; run(); } });
  arch.addEventListener('change', run);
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
    { label: 'Gifts + archive', sql: "SELECT name, price FROM products WHERE category = 'Gifts'\nUNION\nSELECT name, price FROM archive" },
    { label: 'Keep repeats', sql: "SELECT name, price FROM products WHERE category = 'Gifts'\nUNION ALL\nSELECT name, price FROM archive" },
    { label: 'Too few columns', sql: 'SELECT name, price FROM products\nUNION\nSELECT name FROM archive' },
    { label: 'Kinds swapped', sql: 'SELECT name, price FROM products\nUNION\nSELECT price, name FROM archive' },
    { label: 'NULL filler', sql: 'SELECT name, price, category FROM products\nUNION\nSELECT name, price, NULL FROM archive' },
    { label: 'Sorted together', sql: 'SELECT name, price FROM products\nUNION\nSELECT name, price FROM archive\nORDER BY 2 DESC' },
    { label: 'Fixed values', sql: "SELECT 'hello', 42" },
    { label: 'Oracle style', sql: "SELECT 'hello', 42 FROM dual" },
  ],
});

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'What happens when this query runs?',
    code: 'SELECT name, price FROM products\nUNION\nSELECT name FROM archive',
    options: [
      { text: 'An error: the two SELECTs return different numbers of columns', correct: true, feedback: 'The first SELECT has 2 columns and the second has 1. Every SELECT in a UNION must have the same number.' },
      { text: 'It works, and the archive rows get an empty price', correct: false, feedback: 'The database never fills gaps for you. You have to add a filler, such as NULL, yourself.' },
      { text: 'It returns only the products, ignoring the archive', correct: false, feedback: 'A broken UNION isn\'t half-run. The whole query fails.' },
      { text: 'It works, because both SELECTs have a column called name', correct: false, feedback: 'Names don\'t matter to UNION. Columns are matched by position, and the count must match.' },
    ],
  },
  {
    prompt: 'In a strict database such as PostgreSQL, what happens with this query?',
    code: "SELECT name, price FROM products\nUNION\nSELECT name, 'cheap' FROM archive",
    options: [
      { text: 'An error: column 2 holds numbers in one SELECT and text in the other', correct: true, feedback: 'price is a number, and \'cheap\' is text. In a UNION each column must hold the same kind of value.' },
      { text: 'It works: every archive row gets the price “cheap”', correct: false, feedback: 'The column counts match, but the kinds don\'t. Strict databases refuse.' },
      { text: 'An error: the SELECTs have different numbers of columns', correct: false, feedback: 'Both have 2 columns. The problem is the kind of value in column 2.' },
      { text: 'It works, because fixed values are allowed in a SELECT', correct: false, feedback: 'Fixed values are allowed, but they still have to be the right kind for their column.' },
    ],
  },
  {
    prompt: 'You need a filler for a column, and you don\'t know if that column holds numbers or text. Which value is safe in either case?',
    options: [
      { text: '<code>NULL</code>', correct: true, feedback: 'NULL has no kind of its own, so it fits any column.' },
      { text: "<code>'abc'</code>", correct: false, feedback: "'abc' is text. It would clash with a number column." },
      { text: '<code>0</code>', correct: false, feedback: '0 is a number. It would clash with a text column.' },
      { text: "<code>''</code>", correct: false, feedback: "'' is empty text, which is still text. It would clash with a number column." },
    ],
  },
  {
    prompt: 'The same product (same name, same price) is returned by both SELECTs. How many times does it appear?',
    options: [
      { text: 'Once with UNION, twice with UNION ALL', correct: true, feedback: 'UNION removes exact repeats; UNION ALL keeps everything.' },
      { text: 'Twice with UNION, once with UNION ALL', correct: false, feedback: 'It\'s the other way round: ALL means “keep all rows”.' },
      { text: 'Twice either way', correct: false, feedback: 'Plain UNION removes exact repeats, like DISTINCT.' },
      { text: 'Once either way', correct: false, feedback: 'UNION ALL keeps repeats.' },
    ],
  },
  {
    prompt: 'A page shows each row as “column 1 = title, column 2 = price”. Its query becomes a UNION of products and archive. What does the page show for the archive rows?',
    options: [
      { text: 'Their column 1 as the title and their column 2 as the price, looking just like products', correct: true, feedback: 'The page reads rows by position. It can\'t tell which SELECT a row came from.' },
      { text: 'Nothing: pages only show rows from the products table', correct: false, feedback: 'The page shows whatever rows the query returns. It doesn\'t know about tables.' },
      { text: 'A warning that some rows came from another table', correct: false, feedback: 'The result is one plain table, so there is no marker saying where rows came from.' },
      { text: 'Only the archive rows, replacing the products', correct: false, feedback: 'UNION adds rows underneath. It doesn\'t replace anything.' },
    ],
  },
], { pick: 2 });

initPageChrome();
