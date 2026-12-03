// A table whose rows keep their identity between updates, so re-ordering,
// cutting and merging can be animated. Each row: { key, cells, pos?, cls? }.
//   pos  – the slot the row moves to (defaults to its index)
//   cls  – extra classes: 'cut' (dimmed, struck out), 'gone' (faded away), 'hl' (highlighted)
import { formatValue, escapeHtml } from './sql-engine.js';

export function createMotionTable(host, { rowHeight = 40, caption = '' } = {}) {
  host.classList.add('mt');
  host.style.setProperty('--rh', `${rowHeight}px`);
  host.innerHTML = `${caption ? `<div class="mt-caption">${caption}</div>` : ''}<div class="mt-head" role="row"></div><div class="mt-body"></div>`;
  const head = host.querySelector('.mt-head');
  const body = host.querySelector('.mt-body');
  const els = new Map();

  function update(columns, rows, { headCls = [], slots } = {}) {
    host.style.setProperty('--cols', columns.length);
    // The first column usually holds names, so give it a little more room.
    host.style.setProperty('--grid', columns.length > 1 ? `minmax(0, 1.5fr) repeat(${columns.length - 1}, minmax(0, 1fr))` : 'minmax(0, 1fr)');
    head.innerHTML = columns.map((c, i) => `<div class="mt-th ${headCls[i] || ''}">${c}</div>`).join('');
    const seen = new Set();
    rows.forEach((r, i) => {
      seen.add(r.key);
      let el = els.get(r.key);
      const pos = r.pos ?? i;
      const isNew = !el;
      if (isNew) {
        el = document.createElement('div');
        body.appendChild(el);
        els.set(r.key, el);
      }
      el.innerHTML = r.cells.map((v, ci) => `<div class="mt-td ${v == null ? 'null' : ''} ${headCls[ci] || ''}">${r.raw ? r.raw[ci] : formatValue(v)}</div>`).join('');
      el.className = `mt-row ${r.cls || ''}${isNew ? ' entering' : ''}`;
      el.style.transform = `translateY(${pos * rowHeight}px)`;
      if (isNew) requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('entering')));
    });
    for (const [key, el] of els) {
      if (!seen.has(key)) { el.remove(); els.delete(key); }
    }
    const used = slots ?? rows.reduce((m, r, i) => Math.max(m, (r.pos ?? i) + 1), 0);
    body.style.height = `${Math.max(used, 1) * rowHeight}px`;
  }
  return { update, host };
}

export const label = (s) => escapeHtml(s);
