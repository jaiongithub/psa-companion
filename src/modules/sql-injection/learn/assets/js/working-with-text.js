// Module 5 · Working with text: page wiring.
import { execute, renderTable, highlightSql, escapeHtml, formatValue, SqlError } from './sql-engine.js';
import { shopDb4 } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { mountPlayground } from './playground.js';
import { initPageChrome } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const db = shopDb4;
const products = db.tables.products.rows;
const sqlText = (s) => `'${String(s).replace(/'/g, "''")}'`; // write a value as a SQL text literal
const one = (sql) => execute(db, sql).rows[0][0];

function errorBox(err) {
  return `<div class="error-box"><b>The database couldn't run that.</b><br>${escapeHtml(err.message)}${err.hint ? `<br><span style="color:var(--muted)">${escapeHtml(err.hint)}</span>` : ''}</div>`;
}

// A row of numbered character boxes. classFor(position) adds per-box classes.
function strip(text, classFor = () => '') {
  if (!text.length) return '<span style="color:var(--muted);font-style:italic">(empty text: no characters)</span>';
  return [...text].map((ch, i) => {
    const p = i + 1;
    const space = ch === ' ';
    return `<span class="ch ${space ? 'space' : ''} ${classFor(p)}"><b aria-hidden="true">${space ? '␣' : escapeHtml(ch)}</b><i>${p}</i></span>`;
  }).join('');
}

/* ------------------------------------------------------------------ *
 * 1 · Characters and positions
 * ------------------------------------------------------------------ */
(function characters() {
  const WORD = 'Rubber Duck';
  const el = $('#c-strip');
  const extra = $('#c-extra');
  const states = [
    { cls: () => 'pop hidden-num', extra: '', caption: '<b>Rubber Duck</b>, one character per box: 11 boxes. The gap between the words is a character too, a <b>space</b> (shown as ␣).' },
    { cls: () => '', extra: '', caption: 'Every character gets a <b>position number</b>. SQL starts counting at <b>1</b>, not 0.' },
    { cls: (p) => (p === 7 ? 'hl' : ''), extra: '', caption: 'The space sits at <b>position 7</b>. It\'s counted like any letter.' },
    { cls: (p) => (p === 1 || p === 8 ? 'hl' : ''), extra: '<span class="len-badge">position 1 = <b>R</b> · position 8 = <b>D</b></span>', caption: 'Positions let SQL point at exactly one character: position 1 is <b>R</b>, position 8 is <b>D</b>.' },
    { cls: () => 'counted', extra: `<span class="len-badge"><span class="fn">LENGTH</span>('Rubber Duck') = <b style="color:var(--warn)">${one("SELECT LENGTH('Rubber Duck')")}</b></span>`, caption: 'The number of characters is the string\'s <b>length</b>: 11. The <code>LENGTH</code> function counts them for you (section 3).' },
  ];
  const steps = states.map((s) => ({
    caption: s.caption,
    onEnter: () => { el.innerHTML = strip(WORD, s.cls); extra.innerHTML = s.extra; },
  }));
  createScene({ root: el, captionEl: $('#c-caption'), controlsEl: $('#c-controls'), steps, interval: 3000 });
})();

/* ------------------------------------------------------------------ *
 * 2a · Joining animation
 * ------------------------------------------------------------------ */
(function joinScene() {
  const host = $('#j-pieces');
  const formula = $('#j-formula');
  const piece = (cls, txt) => `<span class="piece ${cls}">${escapeHtml(txt)}</span>`;
  const op = '<span class="piece op">||</span>';
  const duck = products[0];
  const full = "name || ' (' || category || ')'";
  const states = [
    {
      html: [piece('col', 'name'), op, piece('lit', "' ('"), op, piece('col', 'category'), op, piece('lit', "')'")].join(''),
      joined: false,
      formula: highlightSql(full),
      caption: 'Four pieces joined by <code>||</code>: two <span style="color:var(--blue)">columns</span> and two pieces of <span style="color:var(--warn)">fixed text</span>, a space-and-bracket and a closing bracket.',
    },
    {
      html: [piece('col', duck.name), op, piece('lit', ' ('), op, piece('col', duck.category), op, piece('lit', ')')].join(''),
      joined: false,
      formula: `${highlightSql(full)} <span class="eq">for the row</span> <b>${escapeHtml(duck.name)}</b>`,
      caption: 'For each row, the column names are swapped for <b>that row\'s values</b>. Here, the Rubber Duck row.',
    },
    {
      html: [piece('col', duck.name), op, piece('lit', ' ('), op, piece('col', duck.category), op, piece('lit', ')')].join(''),
      joined: true,
      formula: `${highlightSql(full)} <span class="eq">=</span> <span class="res">${escapeHtml(one(`SELECT ${full} FROM products WHERE id = 1`))}</span>`,
      caption: 'The <code>||</code> signs close up and the pieces become <b>one string</b>, exactly as written: nothing added, nothing removed.',
    },
    {
      html: [piece('col', duck.name), op, piece('col', duck.category)].join(''),
      joined: true,
      formula: `${highlightSql('name || category')} <span class="eq">=</span> <span class="res">${escapeHtml(one('SELECT name || category FROM products WHERE id = 1'))}</span>`,
      caption: 'Leave out the separator and the values <b>run together</b>. SQL never adds a space for you.',
    },
  ];
  const steps = states.map((s) => ({
    caption: s.caption,
    onEnter: () => {
      host.classList.remove('joined');
      host.innerHTML = s.html;
      formula.innerHTML = s.formula;
      if (s.joined) requestAnimationFrame(() => requestAnimationFrame(() => host.classList.add('joined')));
    },
  }));
  createScene({ root: host, captionEl: $('#j-caption'), controlsEl: $('#j-controls'), steps, interval: 3200 });
})();

/* ------------------------------------------------------------------ *
 * 2b · Label builder
 * ------------------------------------------------------------------ */
(function builder() {
  const choices = ['name', 'category', 'price', 'released', "' '", "' - '", "' ('", "')'"];
  let pieces = ['name', "' ('", 'category', "')'"];
  let style = 'pipes';
  $('#b-add').innerHTML = choices.map((c) => `<button type="button" class="chip" data-add="${escapeHtml(c)}">+ ${escapeHtml(c)}</button>`).join('');
  function run() {
    $('#b-list').innerHTML = pieces.length
      ? pieces.map((p, i) => `<span class="builder-item" style="border-color:${p.startsWith("'") ? 'rgba(251,191,36,.6)' : 'rgba(96,165,250,.6)'};white-space:pre">${escapeHtml(p)}<button type="button" class="chip-x" data-rm="${i}" aria-label="Remove ${escapeHtml(p)}">×</button></span>`).join('')
      : '<span style="color:var(--muted)">(no pieces yet)</span>';
    if (!pieces.length) { $('#b-sql').textContent = ''; $('#b-out').innerHTML = '<p style="color:var(--muted)">Add some pieces.</p>'; return; }
    const expr = style === 'pipes' ? pieces.join(' || ') : `CONCAT(${pieces.join(', ')})`;
    const sql = `SELECT ${expr} AS label FROM products`;
    $('#b-sql').innerHTML = highlightSql(sql);
    try {
      const r = execute(db, sql);
      const nulls = r.rows.filter(([v]) => v === null).length;
      $('#b-out').innerHTML = renderTable(['label'], r.rows) + `<div class="result-meta">${r.rows.length} rows${nulls ? ` · ${nulls} label${nulls > 1 ? 's are' : ' is'} NULL, because a NULL piece was joined with ||` : ''}</div>`;
    } catch (err) {
      if (!(err instanceof SqlError)) throw err;
      $('#b-out').innerHTML = errorBox(err);
    }
  }
  $('#b-add').addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (b && pieces.length < 8) { pieces.push(b.dataset.add); run(); } });
  $('#b-list').addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) { pieces.splice(Number(b.dataset.rm), 1); run(); } });
  $('#b-style').addEventListener('click', (e) => {
    const b = e.target.closest('[data-style]');
    if (!b) return;
    style = b.dataset.style;
    $('#b-style').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  run();
})();

/* ------------------------------------------------------------------ *
 * 3 · LENGTH
 * ------------------------------------------------------------------ */
(function lengthDemo() {
  const input = $('#l-text');
  function measure() {
    const v = input.value;
    $('#l-strip').innerHTML = strip(v, () => 'counted');
    const n = one(`SELECT LENGTH(${sqlText(v)})`);
    $('#l-formula').innerHTML = `<span class="fn">LENGTH</span>(<span class="str">${escapeHtml(sqlText(v))}</span>) <span class="eq">=</span> <span class="res">${n}</span>`;
  }
  input.addEventListener('input', measure);
  measure();

  const slider = $('#l-n');
  function filter() {
    const n = Number(slider.value);
    $('#l-n-out').textContent = n;
    $('#l-sql').innerHTML = highlightSql(`SELECT name FROM products WHERE LENGTH(name) > ${n}`);
    const all = execute(db, 'SELECT name, LENGTH(name) FROM products ORDER BY 2 DESC');
    const kept = all.rows.filter(([, len]) => len > n).length;
    $('#l-table').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>name</th><th>LENGTH(name)</th><th>&gt; ${n}?</th></tr></thead><tbody>${
      all.rows.map(([name, len]) => `<tr class="${len > n ? 'kept' : 'dropped'}"><td>${escapeHtml(name)}</td><td>${len}</td><td>${len > n ? '<span class="verdict yes">✔</span>' : '<span class="verdict no">✘</span>'}</td></tr>`).join('')
    }</tbody></table></div>`;
    $('#l-meta').textContent = `${kept} of ${all.rows.length} products have names longer than ${n} characters`;
  }
  slider.addEventListener('input', filter);
  filter();
})();

/* ------------------------------------------------------------------ *
 * 4 · SUBSTRING cutter
 * ------------------------------------------------------------------ */
(function cutter() {
  const words = ['pancakes', ...products.slice(0, 7).map((p) => p.name)];
  const sel = $('#s-word');
  sel.innerHTML = words.map((w) => `<option>${escapeHtml(w)}</option>`).join('');
  let start = 4; let len = 3;
  function run() {
    const word = sel.value;
    start = Math.min(Math.max(start, 1), word.length + 1);
    len = Math.min(Math.max(len, 0), word.length);
    $('#s-start').textContent = start;
    $('#s-len').textContent = len;
    $('#s-strip').innerHTML = strip(word, (p) => (p >= start && p < start + len ? 'hl' : ''));
    const res = one(`SELECT SUBSTRING(${sqlText(word)}, ${start}, ${len})`);
    const end = Math.min(start + len - 1, word.length);
    $('#s-formula').innerHTML = `<span class="fn">SUBSTRING</span>(<span class="str">${escapeHtml(sqlText(word))}</span>, <span class="num">${start}</span>, <span class="num">${len}</span>) <span class="eq">=</span> <span class="res">${escapeHtml(sqlText(res))}</span>
      <div style="font-family:var(--sans);font-size:.88rem;color:var(--muted);margin-top:.3rem">${
        len === 0 ? 'A length of 0 takes no characters: empty text.'
          : start > word.length ? `Position ${start} is past the end of the text (it has ${word.length} characters), so the result is empty.`
            : `Start at position ${start} and take ${len} character${len === 1 ? '' : 's'}: positions ${start} to ${start + len - 1}${start + len - 1 > word.length ? `, but the text ends at ${word.length}, so you get ${end - start + 1}` : ''}.`
      }</div>`;
  }
  sel.addEventListener('change', run);
  $('#s-start-minus').addEventListener('click', () => { start--; run(); });
  $('#s-start-plus').addEventListener('click', () => { start++; run(); });
  $('#s-len-minus').addEventListener('click', () => { len--; run(); });
  $('#s-len-plus').addEventListener('click', () => { len++; run(); });
  run();
})();

/* ------------------------------------------------------------------ *
 * 5 · One character at a time
 * ------------------------------------------------------------------ */
(function oneChar() {
  let pos = 1; let op = '='; let letter = 'B';
  const lower = $('#o-lower');
  function letters() {
    const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const set = lower.checked ? abc.toLowerCase() : abc;
    if (lower.checked !== (letter === letter.toLowerCase())) letter = lower.checked ? letter.toLowerCase() : letter.toUpperCase();
    $('#o-letters').innerHTML = [...set].map((c) => `<button type="button" class="chip" data-l="${c}" aria-pressed="${c === letter}" style="font-family:var(--mono);min-width:2.2rem">${c}</button>`).join('');
  }
  function run() {
    $('#o-pos').textContent = pos;
    const cond = `SUBSTRING(name, ${pos}, 1) ${op} '${letter}'`;
    $('#o-sql').innerHTML = highlightSql(`SELECT name FROM products WHERE ${cond}`);
    const all = execute(db, `SELECT name, SUBSTRING(name, ${pos}, 1) FROM products`);
    // The ✔/✘ come from running the real query, so the table never disagrees with the engine.
    const kept = new Set(execute(db, `SELECT name FROM products WHERE ${cond}`).rows.map(([n]) => n));
    const marked = (name) => [...name].map((c, i) => (i + 1 === pos ? `<mark style="background:rgba(94,234,212,.35);color:#fff;border-radius:3px;padding:0 .1em">${c === ' ' ? '␣' : escapeHtml(c)}</mark>` : escapeHtml(c))).join('');
    $('#o-table').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>name</th><th>position ${pos}</th><th>${escapeHtml(op)} '${letter}'?</th></tr></thead><tbody>${
      all.rows.map(([name, ch]) => {
        const k = kept.has(name);
        const shown = ch === '' ? '<span style="color:var(--muted);font-style:italic">(none: name too short)</span>' : `<span class="ch" style="display:inline-flex"><b style="width:1.7rem;height:1.9rem;font-size:1rem">${ch === ' ' ? '␣' : escapeHtml(ch)}</b></span>`;
        return `<tr class="${k ? 'kept' : 'dropped'}"><td>${marked(name)}</td><td>${shown}</td><td>${k ? '<span class="verdict yes">✔</span>' : '<span class="verdict no">✘</span>'}</td></tr>`;
      }).join('')
    }</tbody></table></div>`;
    const emptyKept = all.rows.filter(([name, ch]) => ch === '' && kept.has(name)).length;
    $('#o-meta').textContent = `${kept.size} of ${all.rows.length} rows kept`
      + (emptyKept ? ` · rows with no character here hold empty text, which sorts before every letter, so they pass a < test` : '');
  }
  $('#o-letters').addEventListener('click', (e) => {
    const b = e.target.closest('[data-l]');
    if (!b) return;
    letter = b.dataset.l;
    $('#o-letters').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  $('#o-op').addEventListener('click', (e) => {
    const b = e.target.closest('[data-op]');
    if (!b) return;
    op = b.dataset.op;
    $('#o-op').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  $('#o-pos-minus').addEventListener('click', () => { if (pos > 1) { pos--; run(); } });
  $('#o-pos-plus').addEventListener('click', () => { if (pos < 14) { pos++; run(); } });
  lower.addEventListener('change', () => { letters(); run(); });
  letters();
  run();
})();

/* ------------------------------------------------------------------ *
 * 6 · Dialect phrasebook
 * ------------------------------------------------------------------ */
(function dialects() {
  const D = {
    Oracle: {
      join: "<code>'a' || 'b'</code><br><small>CONCAT exists too, but takes exactly two values.</small>",
      cut: '<code>SUBSTR(text, start, length)</code><br><small>Spelled SUBSTR, not SUBSTRING.</small>',
      measure: '<code>LENGTH(text)</code>',
      fixed: "<code>SELECT 'abc' FROM dual</code><br><small>Every SELECT needs a FROM.</small>",
      sql: "SELECT name || ' - ' || category FROM products WHERE SUBSTR(name, 1, 1) = 'B' AND LENGTH(name) > 5",
      note: 'Changes: SUBSTR instead of SUBSTRING.',
    },
    MySQL: {
      join: "<code>CONCAT('a', 'b')</code><br><small>Careful: in MySQL, || normally means OR, not joining!</small>",
      cut: '<code>SUBSTRING(text, start, length)</code> or <code>SUBSTR(…)</code>',
      measure: '<code>CHAR_LENGTH(text)</code><br><small>LENGTH works too, but counts bytes, which differs for accented letters and emoji.</small>',
      fixed: "<code>SELECT 'abc'</code>",
      sql: "SELECT CONCAT(name, ' - ', category) FROM products WHERE SUBSTRING(name, 1, 1) = 'B' AND CHAR_LENGTH(name) > 5",
      note: 'Changes: CONCAT instead of ||, and CHAR_LENGTH to count characters.',
    },
    PostgreSQL: {
      join: "<code>'a' || 'b'</code> or <code>CONCAT('a', 'b')</code>",
      cut: '<code>SUBSTRING(text, start, length)</code> or <code>SUBSTR(…)</code>',
      measure: '<code>LENGTH(text)</code>',
      fixed: "<code>SELECT 'abc'</code>",
      sql: "SELECT name || ' - ' || category FROM products WHERE SUBSTRING(name, 1, 1) = 'B' AND LENGTH(name) > 5",
      note: 'This is the spelling the practice database uses.',
    },
    'SQL Server': {
      join: "<code>'a' + 'b'</code> or <code>CONCAT('a', 'b')</code><br><small>+ joins text here, and adds numbers.</small>",
      cut: '<code>SUBSTRING(text, start, length)</code><br><small>All three values are required.</small>',
      measure: '<code>LEN(text)</code><br><small>Ignores spaces at the very end.</small>',
      fixed: "<code>SELECT 'abc'</code>",
      sql: "SELECT name + ' - ' + category FROM products WHERE SUBSTRING(name, 1, 1) = 'B' AND LEN(name) > 5",
      note: 'Changes: + instead of ||, and LEN instead of LENGTH.',
    },
  };
  const names = Object.keys(D);
  let cur = 'PostgreSQL';
  $('#d-tabs').innerHTML = names.map((n) => `<button type="button" role="tab" data-d="${n}" aria-selected="${n === cur}">${n}</button>`).join('');
  function show() {
    const d = D[cur];
    $('#d-table').innerHTML = `
      <tr><th>Join text</th><td>${d.join}</td></tr>
      <tr><th>Cut out a piece</th><td>${d.cut}</td></tr>
      <tr><th>Measure text</th><td>${d.measure}</td></tr>
      <tr><th>Capitals / small letters</th><td><code>UPPER(text)</code>, <code>LOWER(text)</code> <small>(the same everywhere)</small></td></tr>
      <tr><th>A fixed value, no table</th><td>${d.fixed}</td></tr>`;
    $('#d-sql').innerHTML = highlightSql(d.sql);
    $('#d-note').textContent = d.note;
    $('#d-tabs').querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.d === cur)));
  }
  $('#d-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { cur = b.dataset.d; show(); } });
  show();
})();

/* ------------------------------------------------------------------ *
 * 7 · One text slot, several values
 * ------------------------------------------------------------------ */
(function packed() {
  const second = $('#w-second');
  const sep = $('#w-sep');
  function run() {
    const sql = `SELECT name || ${sqlText(sep.value)} || ${second.value} FROM products WHERE listed = 1 LIMIT 5`;
    $('#w-sql').innerHTML = highlightSql(sql);
    const r = execute(db, sql);
    $('#w-rows').innerHTML = renderTable(['column 1'], r.rows);
    $('#w-lines').innerHTML = r.rows.map(([line]) => `<li>${line === null ? '<em style="color:#94a3b8">(nothing)</em>' : escapeHtml(line)}</li>`).join('');
  }
  second.addEventListener('change', run);
  sep.addEventListener('change', run);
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
    { label: 'First letters', sql: 'SELECT name, SUBSTRING(name, 1, 1) FROM products' },
    { label: 'Labels with ||', sql: "SELECT name || ' (' || category || ')' FROM products" },
    { label: 'CONCAT', sql: "SELECT CONCAT(name, ' costs ', price) FROM products" },
    { label: 'Long names', sql: 'SELECT name, LENGTH(name) FROM products WHERE LENGTH(name) > 10' },
    { label: 'Starts with B', sql: "SELECT name FROM products WHERE SUBSTRING(name, 1, 1) = 'B'" },
    { label: 'Before M', sql: "SELECT name FROM products WHERE SUBSTRING(name, 1, 1) < 'M'" },
    { label: 'No separator', sql: "SELECT 'Rubber' || 'Duck'" },
    { label: 'Capitals', sql: 'SELECT UPPER(name) FROM archive' },
    { label: 'Maths', sql: 'SELECT name, price, price * 2 FROM products' },
  ],
});

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'What does this return?',
    code: "SELECT SUBSTRING('pancakes', 2, 3)",
    options: [
      { text: "<code>'anc'</code>", correct: true, feedback: 'Start at position 2 (a) and take 3 characters: a, n, c.' },
      { text: "<code>'pan'</code>", correct: false, feedback: "That would be SUBSTRING('pancakes', 1, 3). Position 2 is the a." },
      { text: "<code>'nca'</code>", correct: false, feedback: 'That counts from 0. SQL counts positions from 1, so position 2 is the a.' },
      { text: "<code>'an'</code>", correct: false, feedback: 'The 3 is a length, not an end position. You get three characters.' },
    ],
  },
  {
    prompt: 'What is <code>LENGTH(\'Tea Infuser\')</code>?',
    options: [
      { text: '11', correct: true, feedback: '10 letters plus the space. Spaces are characters too.' },
      { text: '10', correct: false, feedback: "That's just the letters. The space between the words counts as well." },
      { text: '2', correct: false, feedback: 'LENGTH counts characters, not words.' },
      { text: "<code>'Tea Infuser'</code>", correct: false, feedback: 'LENGTH gives back a number, not the text.' },
    ],
  },
  {
    prompt: 'What does this return?',
    code: "SELECT 'Rubber' || 'Duck'",
    options: [
      { text: "<code>'RubberDuck'</code>", correct: true, feedback: '|| joins exactly what it\'s given, with no space added.' },
      { text: "<code>'Rubber Duck'</code>", correct: false, feedback: "SQL never adds a space. You'd need 'Rubber' || ' ' || 'Duck'." },
      { text: 'Two rows: Rubber and Duck', correct: false, feedback: '|| joins text into one value. Stacking rows is UNION\'s job.' },
      { text: 'TRUE', correct: false, feedback: "In most databases || joins text. (MySQL is the exception, where it can mean OR.)" },
    ],
  },
  {
    prompt: 'In the practice database, which products does this keep?',
    code: "WHERE SUBSTRING(name, 1, 1) = 'B'",
    options: [
      { text: 'Products whose name starts with a capital B', correct: true, feedback: 'SUBSTRING(name, 1, 1) is the first character, compared with B.' },
      { text: 'Products whose name contains a B anywhere', correct: false, feedback: 'Only position 1 is checked: the length is 1, starting at 1.' },
      { text: 'Products whose name starts with B or b', correct: false, feedback: "Here 'B' and 'b' are different characters. Use LOWER(…) to ignore case." },
      { text: 'The first product only', correct: false, feedback: 'The condition is checked for every row. It\'s about the first character, not the first row.' },
    ],
  },
  {
    prompt: 'You\'re writing for <strong>MySQL</strong> and want to join a name and a category. Which works?',
    options: [
      { text: "<code>CONCAT(name, ' - ', category)</code>", correct: true, feedback: "CONCAT is MySQL's way to join text." },
      { text: "<code>name || ' - ' || category</code>", correct: false, feedback: 'In MySQL, || normally means OR, so this won\'t join anything.' },
      { text: "<code>name + ' - ' + category</code>", correct: false, feedback: 'That\'s SQL Server\'s style. In MySQL, + only adds numbers.' },
      { text: "<code>JOIN(name, ' - ', category)</code>", correct: false, feedback: 'There is no JOIN function for text. JOIN is something else entirely.' },
    ],
  },
], { pick: 2 });

initPageChrome();
