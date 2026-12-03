// The Bean Counter Café: a made-up loyalty website that every module uses.
// Everything here runs in the browser; no real website is ever contacted.

export const SITE = 'cafe.example';

/** Members of the café. Passwords are practice values shown on the page's practice card. */
export const MEMBERS = [
  { username: 'maya', password: 'latte-art-7', name: 'Maya', email: 'maya@mail.example', stamps: 7, role: 'member' },
  { username: 'leo', password: 'espresso-42', name: 'Leo', email: 'leo@mail.example', stamps: 3, role: 'member' },
  { username: 'priya', password: 'chai-time-9', name: 'Priya', email: 'priya@mail.example', stamps: 9, role: 'member' },
  { username: 'sam', password: 'back-office-3', name: 'Sam', email: 'sam@mail.example', stamps: 1, role: 'staff' },
];
export const findMember = (username) => MEMBERS.find((m) => m.username === username) || null;

export function escapeHtml(v) {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export const mark = (s) => `<mark>${escapeHtml(s)}</mark>`;
export const byteLen = (s) => new TextEncoder().encode(s).length;

/** Raw HTTP message as HTML. `first`, header values and `body` must already be escaped HTML. */
export function httpHtml({ first, headers = [], body = '' }) {
  return `${first}\n${headers.map(([n, v]) => `<span class="hn">${n}:</span> ${v}`).join('\n')}${body ? `\n\n<span class="bd">${body}</span>` : ''}`;
}
export const reqLine = (method, path) => `<span class="m">${method}</span> ${escapeHtml(path)} HTTP/1.1`;
export const resLine = (status) => `HTTP/1.1 <span class="m">${escapeHtml(status)}</span>`;

/** One message card in a conversation: dir is 'req' (browser → site) or 'res' (site → browser). */
export function msg(dir, html, note = '', from = 'Browser') {
  return `<div class="msg ${dir}"><div class="who">${dir === 'req' ? `${from} → cafe.example` : `cafe.example → ${from}`}${note ? ` · <span class="auto">${note}</span>` : ''}</div><pre class="http">${html}</pre></div>`;
}
/** A small data table. Rows are { cells: [html…], cls }. Header text is escaped; cells are HTML. */
export function kvTable(head, rows, cls = '') {
  return `<div class="table-wrap"><table class="data ${cls}"><thead><tr>${head.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead><tbody>${
    rows.length ? rows.map((r) => `<tr class="${r.cls || ''}">${r.cells.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${head.length}" class="null">(empty)</td></tr>`}</tbody></table></div>`;
}

/** Random-looking but repeatable IDs (same sequence on every page load). */
export function idMaker(seed = 7) {
  let s = seed >>> 0;
  return (len = 24) => {
    let out = '';
    while (out.length < len) {
      s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
      out += s.toString(36);
    }
    return out.slice(0, len);
  };
}

/** Form encoding as browsers do it for POST bodies. */
const UNRESERVED = /^[A-Za-z0-9\-_.~*]$/;
export const formEncode = (s) => [...s].map((c) => (c === ' ' ? '+' : UNRESERVED.test(c) ? c : [...new TextEncoder().encode(c)].map((b) => `%${b.toString(16).toUpperCase().padStart(2, '0')}`).join(''))).join('');

/** Link to a section of the SQL course's Module 9, used by refresher cards. */
export const SQL_M9 = '../../sql-injection/learn/input-travels.html';
