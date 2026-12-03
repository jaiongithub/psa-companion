// Module 2 · Picking the rows you want: page wiring.
import { execute, evaluateRows, renderTable, highlightSql, escapeHtml, formatValue, SqlError } from './sql-engine.js';
import { shopDb2 } from './data.js';
import { createScene } from './scene.js';
import { mountQuiz } from './quiz.js';
import { mountPlayground } from './playground.js';
import { initPageChrome, reduceMotion, wait } from './page-chrome.js';

const $ = (sel) => document.querySelector(sel);
const db = shopDb2;
const products = db.tables.products.rows;

const sqlLiteral = (v) => (v === null ? 'NULL' : typeof v === 'number' ? String(v) : `'${v}'`);
const badge = (v) => (v === true ? '<span class="verdict yes" title="true">✔</span>'
  : v === false ? '<span class="verdict no" title="false">✘</span>'
    : '<span class="verdict unk" title="unknown">?</span>');

function verdictTable(columns, rows, verdicts, { caption = '', extraHead = 'kept?', rowClass } = {}) {
  return `<div class="table-wrap"><table class="data">${caption ? `<caption>${caption}</caption>` : ''}
    <thead><tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}<th>${extraHead}</th></tr></thead>
    <tbody>${rows.map((r, i) => `<tr class="${rowClass ? rowClass(i) : (verdicts[i] === true ? 'kept' : 'dropped')}">${columns.map((c) => `<td class="${r[c] == null ? 'null' : ''}">${formatValue(r[c])}</td>`).join('')}<td>${badge(verdicts[i])}</td></tr>`).join('')}</tbody>
  </table></div>`;
}

function errorBox(err, extra = '') {
  return `<div class="error-box"><b>The database couldn't run that.</b><br>${escapeHtml(err.message)}${err.hint ? `<br><span style="color:var(--muted)">${escapeHtml(err.hint)}</span>` : ''}${extra}</div>`;
}

/* ------------------------------------------------------------------ *
 * 1 · Row-by-row filter animation
 * ------------------------------------------------------------------ */
(function filterScene() {
  const SQL = "SELECT name, price FROM products WHERE category = 'Gifts'";
  $('#filter-query').innerHTML = highlightSql(SQL);
  const src = $('#filter-source');
  const res = $('#filter-result');
  const keep = products.map((p) => p.category === 'Gifts');
  const kept = keep.filter(Boolean).length;

  function paint(step) {
    // Row i is checked on step i + 1. The last step is the wrap-up.
    src.innerHTML = `<div class="table-wrap"><table class="data"><caption>Table: products</caption>
      <thead><tr><th>name</th><th>category</th><th>price</th><th>the check</th></tr></thead>
      <tbody>${products.map((p, i) => {
        const checked = i + 1 <= step;
        const cls = i + 1 === step ? 'current' : checked ? (keep[i] ? 'kept' : 'dropped') : '';
        const check = checked ? `<b>'${escapeHtml(p.category)}'</b> = 'Gifts' ${badge(keep[i])}` : '';
        return `<tr class="${cls}"><td>${escapeHtml(p.name)}</td><td>${escapeHtml(p.category)}</td><td>${p.price}</td><td class="check">${check}</td></tr>`;
      }).join('')}</tbody></table></div>`;
    const shown = products.map((p, i) => ({ p, i })).filter(({ i }) => keep[i] && i + 1 <= step);
    res.innerHTML = `<div class="table-wrap"><table class="data"><caption>Result</caption>
      <thead><tr><th>name</th><th>price</th></tr></thead>
      <tbody>${shown.map(({ p, i }) => `<tr class="${i + 1 === step ? 'row-enter' : ''}"><td>${escapeHtml(p.name)}</td><td>${p.price}</td></tr>`).join('')}</tbody></table>
      ${shown.length ? '' : '<div class="empty-result">Nothing yet.</div>'}</div>`;
  }

  const steps = [{ caption: 'The query asks for gifts. The database will now check <b>every row</b> of the products table, one at a time, against <code>category = \'Gifts\'</code>.' }];
  products.forEach((p, i) => {
    steps.push({
      caption: `Row ${i + 1}: <b>${escapeHtml(p.name)}</b>. Its category is <code>'${escapeHtml(p.category)}'</code>. Is <code>'${escapeHtml(p.category)}' = 'Gifts'</code>? ${keep[i] ? '<span class="good">True, so it\'s kept.</span>' : '<span class="bad">False, so it\'s left out.</span>'}`,
    });
  });
  steps.push({ caption: `Done. The condition was true for <b>${kept} of ${products.length}</b> rows, so those are the only ones in the result. Only the columns in the SELECT list are shown.` });
  steps.forEach((s) => { s.onEnter = (_r, n) => paint(n); });
  createScene({ root: $('#filter-scene'), captionEl: $('#filter-caption'), controlsEl: $('#filter-controls'), steps, interval: 1700 });
})();

/* ------------------------------------------------------------------ *
 * 2 · Condition builder
 * ------------------------------------------------------------------ */
(function builder() {
  const colSel = $('#cmp-col');
  const opSel = $('#cmp-op');
  const valIn = $('#cmp-val');
  const cols = db.tables.products.columns.map((c) => c.name);
  colSel.innerHTML = cols.map((c) => `<option ${c === 'price' ? 'selected' : ''}>${c}</option>`).join('');
  opSel.value = '<';
  const presets = [
    ['price', '<', '10'],
    ['category', '=', "'Home'"],
    ['category', '<>', "'Gifts'"],
    ['released', '>=', "'2024-01-01'"],
    ['id', '=', '3'],
    ['category', '=', 'Home'],
  ];
  $('#cmp-presets').innerHTML = presets.map((p, i) => `<button type="button" class="chip" data-p="${i}">${escapeHtml(p.join(' '))}${i === presets.length - 1 ? ' (oops?)' : ''}</button>`).join('');
  $('#cmp-presets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    [colSel.value, opSel.value, valIn.value] = presets[Number(b.dataset.p)];
    run();
  });

  function run() {
    const val = valIn.value.trim();
    const sql = `SELECT * FROM products WHERE ${colSel.value} ${opSel.value} ${val}`;
    $('#cmp-sql').innerHTML = highlightSql(sql);
    const out = $('#cmp-out');
    const meta = $('#cmp-meta');
    try {
      if (!val) throw new SqlError('The comparison needs a value on the right-hand side.', 'Type a number like 10, or text in quotes like \'Home\'.');
      const r = evaluateRows(db, sql);
      out.innerHTML = verdictTable(r.allColumns, r.allRows, r.verdicts);
      const n = r.verdicts.filter((v) => v === true).length;
      const unknown = r.verdicts.filter((v) => v === null).length;
      meta.innerHTML = `${n} of ${r.allRows.length} rows kept${unknown ? ` · ${unknown} row${unknown > 1 ? 's' : ''} gave “unknown” (?) because the value is NULL, so ${unknown > 1 ? 'they were' : 'it was'} left out too` : ''}`;
    } catch (err) {
      if (!(err instanceof SqlError)) throw err;
      let extra = '';
      if (/no column called/.test(err.message) && /^[A-Za-z_]/.test(val)) {
        extra = `<br><span class="tip">💡 Without quotes, the database reads <code>${escapeHtml(val)}</code> as the <em>name of a column</em>. If you meant the text, write <code>'${escapeHtml(val)}'</code>.</span>`;
      }
      out.innerHTML = errorBox(err, extra);
      meta.textContent = '';
    }
  }
  [colSel, opSel].forEach((el) => el.addEventListener('change', run));
  valIn.addEventListener('input', run);
  run();
})();

/* ------------------------------------------------------------------ *
 * 3 · Quote reader
 * ------------------------------------------------------------------ */
(function quoteReader() {
  const examples = [
    { label: "category = 'Gifts'", sql: "WHERE category = 'Gifts'", explain: '<span class="good">✔ One piece of text: <code>Gifts</code>.</span> Opened by the first quote, closed by the second.' },
    { label: "name = 'Rubber Duck'", sql: "WHERE name = 'Rubber Duck'", explain: '<span class="good">✔ One piece of text: <code>Rubber Duck</code>.</span> Spaces inside the quotes are part of the text.' },
    { label: "name = 'Kid''s Kite'", sql: "WHERE name = 'Kid''s Kite'", explain: '<span class="good">✔ One piece of text: <code>Kid\'s Kite</code>.</span> The doubled quote (purple) is read as one apostrophe <em>inside</em> the text, so the text carries on.' },
    { label: "name = 'Kid's Kite'", sql: "WHERE name = 'Kid's Kite'", explain: '<span class="bad">✘ Error.</span> The apostrophe in <em>Kid\'s</em> was read as the <em>closing</em> quote, so the text was just <code>Kid</code>. The database then tried to read <code>s Kite</code> as SQL words, and the final quote opened new text that never closes.' },
  ];
  const reader = $('#reader');
  const status = $('#reader-status');
  let current = 0;
  let run = 0; // cancels an older animation when a new one starts

  // Work out each character's role once.
  function analyse(sql) {
    const roles = [];
    let inText = false;
    for (let i = 0; i < sql.length; i++) {
      const ch = sql[i];
      if (ch === "'") {
        if (!inText) { roles[i] = 'quote-open'; inText = true; continue; }
        if (sql[i + 1] === "'") { roles[i] = 'quote-esc'; roles[i + 1] = 'quote-esc'; i++; continue; }
        roles[i] = 'quote-close'; inText = false; continue;
      }
      roles[i] = inText ? 'in-text' : '';
    }
    return { roles, unclosed: inText };
  }

  function modeChips(inText) {
    return `<span class="mode-chip ${inText ? '' : 'on'}" style="${inText ? '' : 'background:var(--accent);border-color:var(--accent)'}">SQL mode</span><span class="mode-chip ${inText ? 'on' : ''}">TEXT mode</span>`;
  }

  function draw(upTo) {
    const ex = examples[current];
    const { roles } = analyse(ex.sql);
    reader.innerHTML = [...ex.sql].map((ch, i) => {
      const cls = i < upTo ? roles[i] : 'unread';
      return `<span class="${cls}${i === upTo - 1 ? ' cursor' : ''}">${escapeHtml(ch)}</span>`;
    }).join('');
    let inText = false;
    for (let i = 0; i < upTo; i++) {
      if (roles[i] === 'quote-open') inText = true;
      if (roles[i] === 'quote-close') inText = false;
    }
    if (upTo >= ex.sql.length) status.innerHTML = `${modeChips(inText)} <span>${ex.explain}</span>`;
    else status.innerHTML = `${modeChips(inText)} <span style="color:var(--muted)">Reading…</span>`;
  }

  async function play() {
    const me = ++run;
    const len = examples[current].sql.length;
    for (let i = 1; i <= len; i++) {
      if (me !== run) return;
      draw(i);
      await wait(90);
    }
  }

  $('#reader-examples').innerHTML = examples.map((e, i) => `<button type="button" class="chip" data-i="${i}" aria-pressed="${i === 0}">${escapeHtml(e.label)}</button>`).join('');
  $('#reader-examples').addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    current = Number(b.dataset.i);
    $('#reader-examples').querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    play();
  });
  $('#reader-play').addEventListener('click', play);
  $('#reader-instant').addEventListener('click', () => { run++; draw(examples[current].sql.length); });
  draw(0);
  status.innerHTML = `${modeChips(false)} <span style="color:var(--muted)">Pick an example, then press “Read it”.</span>`;
})();

/* ------------------------------------------------------------------ *
 * 4 · AND / OR / NOT lab
 * ------------------------------------------------------------------ */
(function logicLab() {
  const A = "category = 'Gifts'";
  const B = 'price < 20';
  let join = 'AND'; let notA = false; let notB = false;
  const notABtn = $('#not-a'); const notBBtn = $('#not-b');

  function run() {
    const a = `${notA ? 'NOT ' : ''}${A}`;
    const b = `${notB ? 'NOT ' : ''}${B}`;
    const sql = `SELECT name, category, price FROM products WHERE ${a} ${join} ${b}`;
    $('#logic-sql').innerHTML = highlightSql(sql);
    const va = evaluateRows(db, `SELECT * FROM products WHERE ${a}`).verdicts;
    const vb = evaluateRows(db, `SELECT * FROM products WHERE ${b}`).verdicts;
    const r = evaluateRows(db, sql);
    const la = `${notA ? 'NOT ' : ''}A`; const lb = `${notB ? 'NOT ' : ''}B`;
    $('#logic-out').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>name</th><th>category</th><th>price</th><th style="color:var(--blue)">${la}</th><th style="color:var(--pink)">${lb}</th><th>kept?</th></tr></thead><tbody>${
      r.allRows.map((row, i) => `<tr class="${r.verdicts[i] ? 'kept' : 'dropped'}"><td>${escapeHtml(row.name)}</td><td>${escapeHtml(row.category)}</td><td>${row.price}</td><td>${badge(va[i])}</td><td>${badge(vb[i])}</td><td>${badge(r.verdicts[i])}</td></tr>`).join('')
    }</tbody></table></div>`;
    $('#logic-rule').innerHTML = join === 'AND'
      ? `<p style="margin:0 0 .4rem"><b>AND</b>: a row is kept only when <b>${la}</b> and <b>${lb}</b> are <em>both</em> ✔.</p>`
      : `<p style="margin:0 0 .4rem"><b>OR</b>: a row is kept when <b>${la}</b>, <b>${lb}</b>, or both are ✔.</p>`;
    const combos = [[true, true], [true, false], [false, true], [false, false]];
    $('#logic-truth').innerHTML = `<tr><th>${la}</th><th>${lb}</th><th>${la} ${join} ${lb}</th><th>rows</th></tr>${
      combos.map(([x, y]) => {
        const out = join === 'AND' ? x && y : x || y;
        const count = va.filter((v, i) => v === x && vb[i] === y).length;
        return `<tr class="${out ? 'match' : ''}"><td>${badge(x)}</td><td>${badge(y)}</td><td>${badge(out)}</td><td>${count}</td></tr>`;
      }).join('')}`;
    const n = r.verdicts.filter(Boolean).length;
    $('#logic-meta').textContent = `${n} of ${r.allRows.length} rows kept`;
  }
  document.querySelector('.seg').addEventListener('click', (e) => {
    const b = e.target.closest('[data-join]');
    if (!b) return;
    join = b.dataset.join;
    document.querySelectorAll('.seg button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    run();
  });
  notABtn.addEventListener('click', () => { notA = !notA; notABtn.setAttribute('aria-pressed', String(notA)); run(); });
  notBBtn.addEventListener('click', () => { notB = !notB; notBBtn.setAttribute('aria-pressed', String(notB)); run(); });
  run();
})();

/* ------------------------------------------------------------------ *
 * 5 · Precedence animation
 * ------------------------------------------------------------------ */
(function precedence() {
  const expr = $('#prec-expr');
  const kw = (w) => `<span class="kw">${w}</span>`;
  const g = "category = <span class=\"str\">'Gifts'</span>";
  const h = "category = <span class=\"str\">'Home'</span>";
  const p = 'price &lt; <span class="num">15</span>';
  const plain = `${kw('WHERE')} ${g} ${kw('OR')} ${h} ${kw('AND')} ${p}`;
  const dbReading = `${kw('WHERE')} ${g} ${kw('OR')} <span class="grp on"><span class="br show">(</span>${h} ${kw('AND')} ${p}<span class="br show">)</span></span>`;
  const yourBrackets = `${kw('WHERE')} <span class="grp on"><span class="br show">(</span>${g} ${kw('OR')} ${h}<span class="br show">)</span></span> ${kw('AND')} ${p}`;

  const qa = execute(db, "SELECT name, category, price FROM products WHERE category = 'Gifts' OR category = 'Home' AND price < 15");
  const qb = execute(db, "SELECT name, category, price FROM products WHERE (category = 'Gifts' OR category = 'Home') AND price < 15");
  const ra = $('#prec-res-a'); const rb = $('#prec-res-b');
  ra.innerHTML = renderTable(qa.columns, qa.rows, { caption: `Without brackets: ${qa.rows.length} rows` });
  rb.innerHTML = renderTable(qb.columns, qb.rows, { caption: `With brackets around the OR: ${qb.rows.length} rows` });

  const states = [
    { html: plain, a: false, b: false, caption: 'Here\'s a condition with an OR and an AND. Did the writer mean “gifts, or cheap home items”? Or “gifts or home items, as long as they\'re cheap”?' },
    { html: dbReading, a: false, b: false, caption: 'The database doesn\'t guess. <b>AND goes first</b>, so it quietly groups the AND with its two neighbours, as if brackets were there.' },
    { html: dbReading, a: true, b: false, caption: `So it keeps <b>every gift at any price</b>, plus home items under 15. That's ${qa.rows.length} rows.` },
    { html: yourBrackets, a: true, b: false, caption: 'If you meant “gifts or home items, under 15 either way”, you have to <b>write the brackets yourself</b>. Brackets always go first.' },
    { html: yourBrackets, a: true, b: true, caption: `Same words, different grouping: now only <b>${qb.rows.length} rows</b>. Gifts over 15 are left out this time.` },
  ];
  const steps = states.map((s) => ({
    caption: s.caption,
    onEnter: () => {
      expr.innerHTML = s.html;
      ra.classList.toggle('show', s.a);
      rb.classList.toggle('show', s.b);
    },
  }));
  createScene({ root: expr, captionEl: $('#prec-caption'), controlsEl: $('#prec-controls'), steps, interval: 3600 });
})();

/* ------------------------------------------------------------------ *
 * 6 · Comment toggler
 * ------------------------------------------------------------------ */
(function comments() {
  const lines = [
    'SELECT name, price, category',
    'FROM products',
    "WHERE category = 'Gifts'   -- only gifts",
    '  AND price < 20',
  ];
  const off = [false, false, false, false];
  const host = $('#cm-lines');
  const out = $('#cm-out');

  function draw() {
    host.innerHTML = lines.map((l, i) => {
      const text = off[i] ? `-- ${l}` : l;
      return `<div class="code-line ${off[i] ? 'off' : ''}"><button type="button" data-l="${i}" aria-pressed="${off[i]}" aria-label="${off[i] ? 'Uncomment' : 'Comment out'} line ${i + 1}">${off[i] ? 'undo' : '--'}</button><span class="ln">${i + 1}</span><code>${highlightSql(text)}</code></div>`;
    }).join('');
    const sql = lines.map((l, i) => (off[i] ? `-- ${l}` : l)).join('\n');
    try {
      const r = execute(db, sql);
      out.innerHTML = renderTable(r.columns, r.rows) + `<div class="result-meta">${r.rows.length} row${r.rows.length === 1 ? '' : 's'}</div>`;
    } catch (err) {
      if (!(err instanceof SqlError)) throw err;
      let extra = '';
      if (off[2] && !off[3]) extra = '<br><span class="tip">💡 With the WHERE line gone, line 4 starts with AND, but there\'s no condition before it to join onto.</span>';
      out.innerHTML = errorBox(err, extra);
    }
  }
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-l]');
    if (!b) return;
    const i = Number(b.dataset.l);
    off[i] = !off[i];
    draw();
    host.querySelector(`[data-l="${i}"]`).focus();
  });
  draw();
})();

/* ------------------------------------------------------------------ *
 * 7 · NULL lookups
 * ------------------------------------------------------------------ */
(function nulls() {
  const notes = {
    '= NULL': 'Comparing anything with NULL using <code>=</code> gives “unknown”, never true. So no row is kept, not even the one with a missing date.',
    'IS NULL': '<code>IS NULL</code> is the proper way to ask “is this value missing?”. It finds the one product with no release date.',
    'IS NOT NULL': '<code>IS NOT NULL</code> keeps every row that <em>does</em> have a release date.',
  };
  document.querySelector('#null .tries').addEventListener('click', (e) => {
    const b = e.target.closest('[data-null]');
    if (!b) return;
    const sql = b.dataset.null;
    const r = evaluateRows(db, sql);
    const key = Object.keys(notes).reverse().find((k) => sql.includes(k));
    $('#null-out').innerHTML = `<div class="live-sql">${highlightSql(sql)}</div>
      ${verdictTable(['name', 'released'], r.allRows, r.verdicts)}
      <p class="result-meta">${r.rows.length} row${r.rows.length === 1 ? '' : 's'} kept</p>
      <p>${notes[key]}</p>`;
  });
})();

/* ------------------------------------------------------------------ *
 * 8 · Websites: shop listing + login check
 * ------------------------------------------------------------------ */
(function websites() {
  // Tabs
  const tabs = [...document.querySelectorAll('#websites [role="tab"]')];
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((x) => x.setAttribute('aria-selected', String(x === t)));
    document.querySelectorAll('#websites [data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== t.dataset.tab; });
  }));

  const slot = (v) => (v == null ? '<span class="slot">&nbsp;</span>' : `<span class="slot filled">${escapeHtml(v)}</span>`);
  const fixed = (s) => `<span title="Added by the website" style="border-bottom:2px solid var(--accent-2)">${s}</span>`;

  // --- shop
  const SHOP = (cat) => `<span class="kw">SELECT</span> name, price <span class="kw">FROM</span> products <span class="kw">WHERE</span> category = <span style="white-space:nowrap"><span class="str">'</span>${slot(cat)}<span class="str">'</span></span> ${fixed('<span class="kw">AND</span> listed = <span class="num">1</span>')}
    <div class="result-meta" style="margin-top:.4rem"><span class="slot filled">yellow</span> = from you · <span style="border-bottom:2px solid var(--accent-2)">purple underline</span> = added by the website</div>`;
  const tpl = $('#w-template');
  tpl.innerHTML = SHOP(null);
  const cats = ['Gifts', 'Home', 'Kitchen'];
  const catsEl = $('#w-cats');
  catsEl.innerHTML = cats.map((c) => `<button type="button" data-cat="${c}">${c}</button>`).join('');
  let busy = false;

  catsEl.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b || busy) return;
    busy = true;
    const cat = b.dataset.cat;
    catsEl.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
    const url = $('#w-url');
    url.innerHTML = `shop.example/products?category=<mark>${cat}</mark>`;
    url.classList.add('flash');
    $('#w-products').innerHTML = '<p style="color:#64748b;font-size:.9rem;margin:0">Loading…</p>';
    await wait(700);
    url.classList.remove('flash');
    tpl.innerHTML = SHOP(cat);
    await wait(800);
    const r = evaluateRows(db, `SELECT name, price FROM products WHERE category = '${cat}' AND listed = 1`);
    const inCat = r.allRows.map((row, i) => ({ row, v: r.verdicts[i] })).filter(({ row }) => row.category === cat);
    $('#w-rows').innerHTML = `<div class="table-wrap"><table class="data"><thead><tr><th>name</th><th>price</th><th>listed</th><th>kept?</th></tr></thead><tbody>${
      inCat.map(({ row, v }) => `<tr class="${v ? 'kept' : 'hidden-row'}"><td>${escapeHtml(row.name)}</td><td>${row.price}</td><td>${row.listed}</td><td>${badge(v)}</td></tr>`).join('')
    }</tbody></table></div><div class="result-meta">${inCat.filter((x) => !x.v).length ? 'Crossed-out rows match the category, but <code>listed = 1</code> is false for them, so AND leaves them out.' : 'Every product in this category is listed.'}</div>`;
    await wait(800);
    $('#w-products').innerHTML = r.rows.map(([name, price], i) => `<div class="product" style="animation-delay:${i * 90}ms"><b>${escapeHtml(name)}</b><span>$${Number(price).toFixed(2)}</span></div>`).join('');
    busy = false;
  });

  // --- login
  const LOGIN = (u, p) => `<span class="kw">SELECT</span> * <span class="kw">FROM</span> users <span class="kw">WHERE</span> username = <span style="white-space:nowrap"><span class="str">'</span>${slot(u)}<span class="str">'</span></span> <span class="kw">AND</span> password = <span style="white-space:nowrap"><span class="str">'</span>${slot(p)}<span class="str">'</span></span>`;
  const ltpl = $('#lg-template');
  ltpl.innerHTML = LOGIN(null, null);
  const users = db.tables.users;
  const userCols = users.columns.map((c) => c.name);
  const usersEl = $('#lg-users');
  usersEl.innerHTML = renderTable(userCols, users.rows.map((u) => userCols.map((c) => u[c])));

  // Letters and numbers only: this page is about how a normal login query works.
  ['#lg-user', '#lg-pass'].forEach((sel) => {
    const el = $(sel);
    el.addEventListener('input', () => { const clean = el.value.replace(/[^A-Za-z0-9]/g, ''); if (clean !== el.value) el.value = clean; });
  });

  $('#login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const u = $('#lg-user').value.replace(/[^A-Za-z0-9]/g, '');
    const p = $('#lg-pass').value.replace(/[^A-Za-z0-9]/g, '');
    const msg = $('#lg-msg');
    msg.className = 'login-msg'; msg.textContent = 'Checking…';
    ltpl.innerHTML = LOGIN(u, p);
    await wait(700);
    const r = evaluateRows(db, `SELECT * FROM users WHERE username = '${u}' AND password = '${p}'`);
    $('#lg-rows').innerHTML = renderTable(r.columns, r.rows) + `<div class="result-meta">${r.rows.length} row${r.rows.length === 1 ? '' : 's'}</div>`;
    usersEl.innerHTML = verdictTable(userCols, users.rows, r.verdicts, { extraHead: 'match?' });
    await wait(500);
    if (r.rows.length) {
      msg.className = 'login-msg ok';
      msg.textContent = `✔ Welcome back, ${r.rows[0][1]}! (The query returned a row, so the website logs you in as that user.)`;
    } else {
      msg.className = 'login-msg fail';
      msg.textContent = '✘ Invalid username or password. (The query returned no rows.)';
    }
  });
})();

/* ------------------------------------------------------------------ *
 * 9 · Playground
 * ------------------------------------------------------------------ */
mountPlayground({
  db,
  editor: $('#pg-editor'),
  output: $('#pg-output'),
  examplesEl: $('#pg-examples'),
  runBtn: $('#pg-run'),
  clearBtn: $('#pg-clear'),
  examples: [
    { label: 'Cheap things', sql: 'SELECT name, price FROM products WHERE price < 10' },
    { label: 'Gifts under 20', sql: "SELECT name, price FROM products WHERE category = 'Gifts' AND price < 20" },
    { label: 'Gifts or home', sql: "SELECT name, category FROM products WHERE category = 'Gifts' OR category = 'Home'" },
    { label: 'Not kitchen', sql: "SELECT name, category FROM products WHERE NOT category = 'Kitchen'" },
    { label: 'Unlisted products', sql: 'SELECT name, listed FROM products WHERE listed = 0' },
    { label: 'Customers only', sql: "SELECT username, role FROM users WHERE role = 'customer'" },
    { label: 'With a comment', sql: "SELECT name FROM products\nWHERE category = 'Home' -- just home items" },
  ],
});

/* ------------------------------------------------------------------ *
 * Quick check: 2 random questions from a pool of 5
 * ------------------------------------------------------------------ */
mountQuiz($('#quiz'), [
  {
    prompt: 'A product is in the <code>Gifts</code> category and costs <code>30</code>. Which condition keeps it?',
    options: [
      { text: "<code>category = 'Gifts' OR price &lt; 20</code>", correct: true, feedback: 'OR only needs one side to be true, and the category side is.' },
      { text: "<code>category = 'Gifts' AND price &lt; 20</code>", correct: false, feedback: 'AND needs both sides true, but 30 is not less than 20.' },
      { text: "<code>NOT category = 'Gifts'</code>", correct: false, feedback: "NOT flips the answer: category = 'Gifts' is true, so NOT makes it false." },
      { text: '<code>price &lt; 20</code>', correct: false, feedback: '30 is not less than 20, so this is false.' },
    ],
  },
  {
    prompt: 'What happens when this query runs?',
    code: 'SELECT name FROM products WHERE category = Gifts',
    options: [
      { text: 'An error: the database looks for a <em>column</em> called Gifts', correct: true, feedback: 'Without quotes, Gifts is read as a name, not as text. There is no column with that name.' },
      { text: 'It finds the gifts anyway', correct: false, feedback: 'The database never guesses. Text has to be in single quotes.' },
      { text: 'It returns every product', correct: false, feedback: 'The condition isn\'t ignored. It causes an error.' },
      { text: 'It returns no rows, without an error', correct: false, feedback: "It doesn't get that far: the unknown name stops the query with an error." },
    ],
  },
  {
    prompt: 'How does the database group this condition?',
    code: 'WHERE A OR B AND C',
    options: [
      { text: '<code>A OR (B AND C)</code>', correct: true, feedback: 'AND is worked out before OR, just like × before + in maths.' },
      { text: '<code>(A OR B) AND C</code>', correct: false, feedback: 'That would need brackets written in. Without them, AND goes first.' },
      { text: 'Strictly left to right', correct: false, feedback: "SQL doesn't go left to right here. AND always beats OR." },
      { text: "It can't. Mixing AND and OR is an error", correct: false, feedback: 'Mixing them is fine. The database simply follows its order rules.' },
    ],
  },
  {
    prompt: 'What does this query return?',
    code: 'SELECT name FROM products -- WHERE price &lt; 10',
    options: [
      { text: 'The name of every product', correct: true, feedback: 'Everything after -- is a comment, so the WHERE part is ignored.' },
      { text: 'Only the names of products under 10', correct: false, feedback: 'The WHERE part sits after --, so the database never sees it.' },
      { text: 'An error, because of the dashes', correct: false, feedback: '-- is a normal comment marker. It isn\'t an error.' },
      { text: 'The text of the comment', correct: false, feedback: 'Comments are ignored, never returned.' },
    ],
  },
  {
    prompt: "A login page runs <code>SELECT * FROM users WHERE username = '…' AND password = '…'</code>. When does the website log you in?",
    options: [
      { text: 'When the query returns a row', correct: true, feedback: 'A returned row means a user matched both conditions, so the site logs you in as that user.' },
      { text: 'Whenever the username exists, even with a wrong password', correct: false, feedback: 'AND needs both conditions true, so a wrong password means no row.' },
      { text: 'When the query returns no rows', correct: false, feedback: 'No rows means nobody matched, so the login fails.' },
      { text: 'When your browser checks the password itself', correct: false, feedback: 'The check happens on the server, through the database query.' },
    ],
  },
], { pick: 2 });

initPageChrome();
