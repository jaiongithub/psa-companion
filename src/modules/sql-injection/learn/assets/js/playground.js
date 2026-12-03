// Shared SQL playground: example chips, editor, Run (or Ctrl+Enter), friendly errors.
import { execute, renderTable, highlightSql, escapeHtml, SqlError } from './sql-engine.js';

export function mountPlayground({ db, examples, editor, output, examplesEl, runBtn, clearBtn }) {
  examplesEl.innerHTML = examples.map((e, i) => `<button type="button" class="chip" data-ex="${i}">${escapeHtml(e.label)}</button>`).join('');
  examplesEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ex]');
    if (!b) return;
    editor.value = examples[Number(b.dataset.ex)].sql;
    run();
  });

  function run() {
    const sql = editor.value.trim();
    try {
      const res = execute(db, sql);
      output.innerHTML = `<div class="live-sql">${highlightSql(sql)}</div>${renderTable(res.columns, res.rows)}<div class="result-meta">${res.rows.length} row${res.rows.length === 1 ? '' : 's'} · ${res.columns.length} column${res.columns.length === 1 ? '' : 's'} · ${res.table ? `from ${res.table}` : 'no table needed'}</div>`;
    } catch (err) {
      if (!(err instanceof SqlError)) throw err;
      output.innerHTML = `<div class="error-box"><b>The database couldn't run that.</b><br>${escapeHtml(err.message)}${err.hint ? `<br><span style="color:var(--muted)">${escapeHtml(err.hint)}</span>` : ''}</div>`;
    }
  }
  runBtn.addEventListener('click', run);
  clearBtn.addEventListener('click', () => { editor.value = ''; output.innerHTML = ''; editor.focus(); });
  editor.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); } });
  run();
  return { run };
}
