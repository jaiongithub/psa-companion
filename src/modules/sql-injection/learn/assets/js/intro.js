// Module 1 · Introduction to SQL: page wiring.
import { execute, renderTable, highlightSql, escapeHtml, formatValue } from './sql-engine.js';
import { shopDb, tableRows } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { mountPlayground } from './playground.js';
import { initPageChrome, reduceMotion, wait } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);

/* ------------------------------------------------------------------ *
 * 1 · Journey animation
 * ------------------------------------------------------------------ */
createScene({
  root: $('#journey'),
  captionEl: $('#journey-caption'),
  controlsEl: $('#journey-controls'),
  steps: [
    { caption: 'Meet the three players: <b>your browser</b>, the shop\'s <b>web server</b>, and its <b>database</b>, where all the product information is stored.' },
    { caption: 'You click <b>Gifts</b>. Your browser sends a request to the web server: “show me gifts”.' },
    { caption: 'The web server doesn\'t keep the products itself. It writes a question for the database in a language called <b>SQL</b>.' },
    { caption: 'The question, a <b>query</b>, travels to the database.' },
    { caption: 'The database looks through its <b>products</b> table and picks out the rows that match: the four gifts.' },
    { caption: 'It sends those rows back. Just plain data: no colours, no layout.' },
    { caption: 'The web server wraps the data in a web page and sends the page to your browser…' },
    { caption: '…and you see the gifts. Almost every time a page shows stored information, a conversation like this has just happened.' },
  ],
});

/* ------------------------------------------------------------------ *
 * 2 · Table explorer + challenges
 * ------------------------------------------------------------------ */
(function explorer() {
  const t = shopDb.tables.products;
  const cols = t.columns.map((c) => c.name);
  const host = $('#explorer-table');
  host.innerHTML = renderTable(cols, tableRows(shopDb, 'products'), { caption: 'Table: products', className: 'clickable' });
  const table = host.querySelector('table');
  const explain = $('#explorer-explain');
  const chBox = $('#explorer-challenge');
  const chProg = $('#challenge-progress');

  // Make cells keyboard-reachable.
  table.querySelectorAll('tbody td').forEach((td) => { td.tabIndex = 0; });

  const challenges = [
    { text: 'Find the <b>price</b> of the <b>Coffee Mug</b>.', check: (r, c) => t.rows[r].name === 'Coffee Mug' && cols[c] === 'price', done: 'Yes, 7.25. You found the Coffee Mug\'s <em>row</em>, then went across to the price <em>column</em>.' },
    { text: 'One product has <b>no release date</b> yet. Click that empty value.', check: (r, c) => t.rows[r].released === null && cols[c] === 'released', done: 'Right. That\'s a <code>NULL</code>: the database stores “no value here”. You\'ll learn more in the next section.' },
    { text: 'Click any value in the column that tells you what <b>kind of product</b> each row is.', check: (r, c) => cols[c] === 'category', done: 'Yes, that\'s the <code>category</code> column. Every value in it describes the same thing: the product\'s kind.' },
  ];
  let ch = 0;
  function showChallenge() {
    chProg.textContent = ch < challenges.length ? `Challenge ${ch + 1} of ${challenges.length}` : 'All challenges done ✔';
    chBox.innerHTML = ch < challenges.length
      ? `<span class="tag tag-cell">Challenge</span> ${challenges[ch].text}`
      : '<span class="good">✔ All three done.</span> You can read a table: find the row, then go across to the column.';
  }
  showChallenge();

  function select(td) {
    const tr = td.parentElement;
    const r = [...tr.parentElement.children].indexOf(tr);
    const c = [...tr.children].indexOf(td);
    table.querySelectorAll('.hl-row, .hl-col, .hl-cell').forEach((el) => el.classList.remove('hl-row', 'hl-col', 'hl-cell'));
    tr.querySelectorAll('td').forEach((x) => x.classList.add('hl-row'));
    table.querySelectorAll(`tr > :nth-child(${c + 1})`).forEach((x) => x.classList.add('hl-col'));
    td.classList.add('hl-cell');
    const row = t.rows[r];
    const val = row[cols[c]];
    explain.innerHTML = `
      <p style="margin:0 0 .5rem"><span class="tag tag-cell">value</span> <code>${formatValue(val)}</code>${val === null ? ': this means “no value”' : ''}</p>
      <p style="margin:0 0 .5rem"><span class="tag tag-row">row ${r + 1}</span> one product: <b>${escapeHtml(row.name)}</b>, with all its details.</p>
      <p style="margin:0"><span class="tag tag-col">column</span> <code>${cols[c]}</code>: the ${cols[c]} of <em>every</em> product.</p>`;
    if (ch < challenges.length) {
      if (challenges[ch].check(r, c)) {
        chBox.innerHTML = `<span class="good">✔</span> ${challenges[ch].done}`;
        ch++;
        setTimeout(showChallenge, reduceMotion() ? 1500 : 3200);
      }
    }
  }
  table.addEventListener('click', (e) => { const td = e.target.closest('tbody td'); if (td) select(td); });
  table.addEventListener('keydown', (e) => {
    const td = e.target.closest('tbody td');
    if (td && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); select(td); }
  });
})();

/* ------------------------------------------------------------------ *
 * 3 · Value-type sorter
 * ------------------------------------------------------------------ */
(function sorter() {
  const CHOICES = ['Number', 'Text', 'Date', 'True / false', 'NULL (no value)'];
  const items = [
    { v: '42', html: '<span class="num">42</span>', a: 'Number', why: 'Digits with no quotes around them make a number.' },
    { v: "'Rubber Duck'", html: '<span class="str">\'Rubber Duck\'</span>', a: 'Text', why: 'Single quotes around it make it text.' },
    { v: '4.99', html: '<span class="num">4.99</span>', a: 'Number', why: 'Numbers can have a decimal point. Still no quotes, so still a number.' },
    { v: "'42'", html: '<span class="str">\'42\'</span>', a: 'Text', why: 'This is the tricky one! The quotes make it text, even though it\'s made of digits.' },
    { v: 'NULL', html: '<span class="kw">NULL</span>', a: 'NULL (no value)', why: 'NULL means there\'s no value at all. Note that it has no quotes; <code>\'NULL\'</code> would just be the text N-U-L-L.' },
    { v: "'2024-05-20'", html: '<span class="str">\'2024-05-20\'</span>', a: 'Date', why: 'Year-month-day in quotes is how dates are usually written. A date column stores it as a real date.' },
    { v: 'TRUE', html: '<span class="kw">TRUE</span>', a: 'True / false', why: 'TRUE and FALSE are the only two values of the true/false type, also called a boolean.' },
    { v: "''", html: '<span class="str">\'\'</span>', a: 'Text', why: 'Two quotes with nothing between them is <em>empty text</em>. It\'s still text, which makes it different from NULL.' },
  ];
  let i = 0; let score = 0; let firstTry = true;
  const valEl = $('#sorter-value');
  const choicesEl = $('#sorter-choices');
  const fbEl = $('#sorter-feedback');
  const scoreEl = $('#sorter-score');

  function show() {
    if (i >= items.length) {
      valEl.innerHTML = '🎉';
      choicesEl.innerHTML = '<button type="button" data-restart>Go again</button>';
      fbEl.innerHTML = `<span class="good">Done!</span> ${score} of ${items.length} right on the first try. The quote marks are the key clue.`;
      scoreEl.textContent = '';
      return;
    }
    firstTry = true;
    valEl.innerHTML = items[i].html;
    valEl.classList.remove('pop'); void valEl.offsetWidth; valEl.classList.add('pop');
    choicesEl.innerHTML = CHOICES.map((c) => `<button type="button" class="chip" data-choice="${c}">${c}</button>`).join('');
    fbEl.textContent = '';
    scoreEl.textContent = `Value ${i + 1} of ${items.length}`;
  }
  choicesEl.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-restart')) { i = 0; score = 0; show(); return; }
    if (b.hasAttribute('data-next')) { i++; show(); return; }
    const it = items[i];
    if (b.dataset.choice === it.a) {
      if (firstTry) score++;
      fbEl.innerHTML = `<span class="good">✔ ${it.a}.</span> ${it.why}`;
      choicesEl.innerHTML = '<button type="button" class="primary" data-next>Next value ›</button>';
      choicesEl.querySelector('button').focus();
    } else {
      firstTry = false;
      b.disabled = true;
      fbEl.innerHTML = '<span class="bad">✘ Not that one.</span> Look at the quote marks, or the lack of them, and try again.';
    }
  });
  show();
})();

/* ------------------------------------------------------------------ *
 * 4 · SELECT anatomy animation
 * ------------------------------------------------------------------ */
(function anatomy() {
  const cols = shopDb.tables.products.columns.map((c) => c.name);
  const src = $('#anatomy-source');
  src.innerHTML = renderTable(cols, tableRows(shopDb, 'products'), { caption: 'Table: products' });
  const res = execute(shopDb, 'SELECT name, price FROM products');
  const resEl = $('#anatomy-result');
  resEl.innerHTML = renderTable(res.columns, res.rows, { caption: 'Result' });
  const toks = [...document.querySelectorAll('#anatomy-query .tok')];
  const srcTable = src.querySelector('table');
  const caption = srcTable.querySelector('caption');
  const arrow = $('#anatomy-arrow');

  function paint(step) {
    toks.forEach((tk) => {
      const n = Number(tk.dataset.t);
      tk.classList.toggle('show', n <= step);
      tk.classList.toggle('focus', n === step);
    });
    const picking = step >= 2;
    srcTable.querySelectorAll('tr').forEach((tr) => {
      [...tr.children].forEach((cell, ci) => {
        const wanted = cols[ci] === 'name' || cols[ci] === 'price';
        cell.classList.toggle('hl-col', picking && wanted);
        cell.classList.toggle('dim', picking && !wanted);
      });
    });
    caption.style.color = step >= 4 ? 'var(--accent)' : '';
    caption.style.fontWeight = step >= 4 ? '700' : '';
    arrow.classList.toggle('show', step >= 5);
    resEl.classList.toggle('show', step >= 5);
  }

  const steps = [
    'Here\'s the whole <b>products</b> table. Let\'s ask for just the names and prices.',
    '<b>SELECT</b> means “show me…”. Every question that reads data starts with it.',
    'Next comes the <b>list of columns</b> you want, separated by commas. Watch those two columns light up.',
    '<b>FROM</b> means “…taken from this table”.',
    'Then the <b>table\'s name</b>: <code>products</code>. The question is complete.',
    'The database answers with a <b>new, smaller table</b>: every row, but only the columns you asked for.',
  ].map((caption) => ({ caption, onEnter: (_root, s) => paint(s) }));

  createScene({ root: $('#anatomy'), captionEl: $('#anatomy-caption'), controlsEl: $('#anatomy-controls'), steps, interval: 2800 });
})();

/* ------------------------------------------------------------------ *
 * 5 · Column picker
 * ------------------------------------------------------------------ */
(function picker() {
  const tablesEl = $('#picker-tables');
  const colsEl = $('#picker-columns');
  const sqlEl = $('#picker-sql');
  const out = $('#picker-result');
  const meta = $('#picker-meta');
  let tableName = 'products';
  let picked = ['name', 'price'];
  let star = false;

  tablesEl.innerHTML = Object.keys(shopDb.tables).map((n) => `<label><input type="radio" name="picker-table" value="${n}" ${n === tableName ? 'checked' : ''}> ${n}</label>`).join('');

  function drawColumns() {
    const cols = shopDb.tables[tableName].columns.map((c) => c.name);
    colsEl.innerHTML = `<label><input type="checkbox" data-star ${star ? 'checked' : ''}> * (all columns)</label>` +
      cols.map((c) => `<label><input type="checkbox" value="${c}" ${picked.includes(c) ? 'checked' : ''} ${star ? 'disabled' : ''}> ${c}</label>`).join('');
  }

  function run() {
    const list = star ? '*' : picked.join(', ');
    if (!list) {
      sqlEl.innerHTML = `${highlightSql('SELECT')} <span class="bad">???</span> ${highlightSql(`FROM ${tableName}`)}`;
      out.innerHTML = '<div class="error-box"><b>Nothing to show.</b> A SELECT needs at least one column. Tick one, or tick * for all of them.</div>';
      meta.textContent = '';
      return;
    }
    const sql = `SELECT ${list} FROM ${tableName}`;
    sqlEl.innerHTML = highlightSql(sql);
    sqlEl.classList.remove('flash'); void sqlEl.offsetWidth; sqlEl.classList.add('flash');
    const res = execute(shopDb, sql);
    out.innerHTML = renderTable(res.columns, res.rows);
    const total = shopDb.tables[tableName].columns.length;
    meta.textContent = `${res.rows.length} rows · ${res.columns.length} of ${total} columns`;
  }

  tablesEl.addEventListener('change', (e) => {
    tableName = e.target.value;
    picked = tableName === 'products' ? ['name', 'price'] : ['customer', 'quantity'];
    star = false;
    drawColumns(); run();
  });
  colsEl.addEventListener('change', (e) => {
    const box = e.target;
    if (box.hasAttribute('data-star')) { star = box.checked; drawColumns(); run(); return; }
    if (box.checked) picked.push(box.value); else picked = picked.filter((c) => c !== box.value);
    run();
  });
  drawColumns(); run();
})();

/* ------------------------------------------------------------------ *
 * 6 · Shop simulator: the template gets filled
 * ------------------------------------------------------------------ */
(function shop() {
  const cats = ['Gifts', 'Home', 'Kitchen', 'Toys'];
  const catsEl = $('#shop-cats');
  const urlEl = $('#shop-url');
  const prodEl = $('#shop-products');
  const recvEl = $('#shop-received');
  const tplEl = $('#shop-template');
  const rowsEl = $('#shop-rows');
  const stages = [...document.querySelectorAll('#shop-pipeline li')];
  const TEMPLATE = (slot) => `<span class="kw">SELECT</span> name, price <span class="kw">FROM</span> products <span class="kw">WHERE</span> category = <span style="white-space:nowrap"><span class="str">'</span>${slot}<span class="str">'</span></span>`;
  tplEl.innerHTML = TEMPLATE('<span class="slot">&nbsp;</span>');
  catsEl.innerHTML = cats.map((c) => `<button type="button" data-cat="${c}">${c}</button>`).join('');
  let busy = false;

  function stage(n) {
    stages.forEach((li, i) => { li.classList.toggle('active', i === n); li.classList.toggle('done', i < n); });
  }

  async function choose(cat) {
    if (busy) return;
    busy = true;
    catsEl.querySelectorAll('button').forEach((b) => { b.classList.toggle('on', b.dataset.cat === cat); b.disabled = true; });
    tplEl.innerHTML = TEMPLATE('<span class="slot">&nbsp;</span>');
    rowsEl.innerHTML = '<div class="template" style="color:var(--muted)">(waiting…)</div>';
    prodEl.innerHTML = '<p style="color:#64748b;font-size:.9rem;margin:0">Loading…</p>';
    recvEl.textContent = '(waiting…)';

    stage(0); await wait(700);

    stage(1);
    urlEl.innerHTML = `shop.example/products?category=<mark>${cat}</mark>`;
    urlEl.classList.add('flash');
    await wait(900);
    urlEl.classList.remove('flash');
    recvEl.innerHTML = `category = <span class="str">${cat}</span>`;
    await wait(700);

    stage(2);
    tplEl.innerHTML = TEMPLATE(`<span class="slot filled">${cat}</span>`);
    await wait(1100);

    stage(3);
    // Values come only from the fixed buttons above, so the query is always well-formed here.
    const res = execute(shopDb, `SELECT name, price FROM products WHERE category = '${cat}'`);
    rowsEl.innerHTML = renderTable(res.columns, res.rows) + `<div class="result-meta">${res.rows.length} row${res.rows.length === 1 ? '' : 's'}</div>`;
    await wait(1100);

    stage(4);
    prodEl.innerHTML = res.rows.length
      ? res.rows.map(([name, price], i) => `<div class="product" style="animation-delay:${i * 90}ms"><b>${escapeHtml(name)}</b><span>$${Number(price).toFixed(2)}</span></div>`).join('')
      : '<p style="color:#64748b;font-size:.9rem;margin:0">No products found in this category.</p>';
    await wait(600);
    stages.forEach((li) => { li.classList.remove('active'); li.classList.add('done'); });

    catsEl.querySelectorAll('button').forEach((b) => { b.disabled = false; });
    busy = false;
  }

  catsEl.addEventListener('click', (e) => { const b = e.target.closest('button[data-cat]'); if (b) choose(b.dataset.cat); });
})();

/* ------------------------------------------------------------------ *
 * 7 · Playground
 * ------------------------------------------------------------------ */
mountPlayground({
  db: shopDb,
  editor: $('#pg-editor'),
  output: $('#pg-output'),
  examplesEl: $('#pg-examples'),
  runBtn: $('#pg-run'),
  clearBtn: $('#pg-clear'),
  examples: [
    { label: 'Every column', sql: 'SELECT * FROM products' },
    { label: 'Names and prices', sql: 'SELECT name, price FROM products' },
    { label: 'Who ordered what', sql: 'SELECT customer, product_id, quantity FROM orders' },
    { label: 'Reversed order', sql: 'SELECT price, name FROM products' },
    { label: 'A typo, on purpose', sql: 'SELECT nme FROM products' },
  ],
});

/* ------------------------------------------------------------------ *
 * Summary printing, quiz, page chrome
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'In a database table, what is a <em>row</em>?',
    options: [
      { text: 'One complete record, such as one product with all its details', correct: true, feedback: 'A row holds everything about one thing.' },
      { text: 'One kind of detail, such as every product\'s price', correct: false, feedback: 'That describes a column. Columns run down; rows run across.' },
      { text: 'A single value, such as 4.99', correct: false, feedback: 'A single value is where one row meets one column.' },
      { text: 'The name of the table', correct: false, feedback: 'The table\'s name (like products) is an identifier, not a row.' },
    ],
  },
  {
    prompt: 'Which of these values is <em>text</em>?',
    options: [
      { text: "<code>'42'</code>", correct: true, feedback: 'The single quotes make it text, even though it\'s made of digits.' },
      { text: '<code>42</code>', correct: false, feedback: 'With no quotes, 42 is a number.' },
      { text: '<code>NULL</code>', correct: false, feedback: 'NULL means no value at all. It isn\'t text.' },
      { text: '<code>TRUE</code>', correct: false, feedback: 'TRUE is a true/false (boolean) value.' },
    ],
  },
  {
    prompt: 'The <code>products</code> table has 5 columns and 8 rows. What comes back from this query?',
    code: 'SELECT name FROM products',
    options: [
      { text: '8 rows, 1 column', correct: true, feedback: 'The column list narrows the columns. Every row still comes back.' },
      { text: '1 row, 1 column', correct: false, feedback: 'Choosing columns doesn\'t reduce the number of rows.' },
      { text: '8 rows, 5 columns', correct: false, feedback: 'That would be SELECT *. Here only name was asked for.' },
      { text: 'An error, because the other columns are missing', correct: false, feedback: 'Leaving columns out is fine. That\'s the whole point of the column list.' },
    ],
  },
  {
    prompt: 'You click a category and the address becomes <code>shop.example/products?category=Home</code>. What happens next?',
    options: [
      { text: 'The web server puts <em>Home</em> into its ready-made query and sends that query to the database', correct: true, feedback: 'The server fills the blank in its query template with your value.' },
      { text: 'Your browser sends SQL directly to the database', correct: false, feedback: 'Browsers never talk to the database. The web server sits in between.' },
      { text: 'The database reads the URL itself', correct: false, feedback: 'The database only ever sees SQL queries, which the web server writes.' },
      { text: 'Nothing: the page already contained every product', correct: false, feedback: 'The products live in the database, so the server has to ask for them.' },
    ],
  },
  {
    prompt: 'Which statement correctly shows the name and price of every product?',
    options: [
      { text: '<code>SELECT name, price FROM products</code>', correct: true, feedback: 'SELECT, the columns separated by a comma, FROM, then the table.' },
      { text: '<code>FROM products SELECT name, price</code>', correct: false, feedback: 'The order is fixed: SELECT comes first, then FROM.' },
      { text: '<code>SELECT name price FROM products</code>', correct: false, feedback: 'Without the comma, SQL reads "price" as a new label for the name column, so you get one column instead of two.' },
      { text: '<code>SELECT name, price IN products</code>', correct: false, feedback: 'The table is named after FROM, not IN.' },
    ],
  },
], { pick: 2 });

initPageChrome();
