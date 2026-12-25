/**
 * Chapter 4 simulator: a signed token.
 * The token and its key are made up for practice and open nothing.
 */
import { escapeHtml, collectUi, simBox, panel, storyBox, button, PRIMARY, ChoiceRow } from './sim-kit.js?v=20261201c';

const HEADER = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9';
/** Real HS256 signatures, worked out beforehand, so every change gives the signature a real server would expect. */
const VERSIONS = {
    original: { label: 'As the server made it', payload: 'eyJ1c2VyIjoic2FtIiwicm9sZSI6ImN1c3RvbWVyIiwiZXhwIjoxOTI0OTkyMDAwfQ', expected: '99MlQFXF1FiMz5U93BmEDHIfUinQIoBn3PpBbdH_qKs' },
    role: { label: 'Change customer to staff', payload: 'eyJ1c2VyIjoic2FtIiwicm9sZSI6InN0YWZmIiwiZXhwIjoxOTI0OTkyMDAwfQ', expected: '9qFc1oqerdlLxhN5HstU3je21PSXivg7tti6cmuXKaU' },
    user: { label: 'Change sam to alex', payload: 'eyJ1c2VyIjoiYWxleCIsInJvbGUiOiJjdXN0b21lciIsImV4cCI6MTkyNDk5MjAwMH0', expected: 'zOUUaS8cjQLEWYNh3cfk4sxtDL8Z6zLPy5dxR7UnFUk' }
};
const SIGNATURE = VERSIONS.original.expected;

const decode = part => JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')));
const COLORS = { header: '#c4b5fd', payload: '#6ee7b7', signature: '#fcd34d' };

export class TokenSim {
    constructor(host) {
        const part = (key, title, note) => `
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 min-w-0">
                <div class="text-sm font-semibold" style="color:${COLORS[key]}">${title}</div>
                <div class="text-xs text-slate-400 mb-2">${note}</div>
                <pre data-ui="${key}" class="text-sm font-mono text-slate-200 whitespace-pre-wrap break-all"></pre>
            </div>`;
        host.innerHTML = simBox(`
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap gap-2" data-ui="versions"></div>
                <div class="flex flex-wrap gap-2">${button('data-send', 'Send it to the server', PRIMARY)}${button('data-reset', 'Start over')}</div>
            </div>
            ${panel('The token your browser holds', '<div data-ui="token" class="text-sm font-mono break-all leading-relaxed"></div>')}
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                ${part('header', '1. Header', 'how it was signed')}
                ${part('payload', '2. Payload', 'the facts, readable by anyone')}
                ${part('signature', '3. Signature', 'made with a key only the server has')}
            </div>
            <div data-ui="check"></div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelector('[data-send]').onclick = () => this.send();
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    reset() {
        new ChoiceRow(this.ui.versions, Object.entries(VERSIONS).map(([k, v]) => [k, v.label]), 'original', value => this.pick(value));
        this.pick('original');
    }

    pick(key) {
        this.key = key;
        const { payload } = VERSIONS[key];
        const dot = '<span class="text-white font-bold">.</span>';
        this.ui.token.innerHTML = `<span style="color:${COLORS.header}">${HEADER}</span>${dot}<span style="color:${COLORS.payload}">${payload}</span>${dot}<span style="color:${COLORS.signature}">${SIGNATURE}</span>`;
        this.ui.header.textContent = JSON.stringify(decode(HEADER), null, 1);
        const facts = decode(payload);
        const original = decode(VERSIONS.original.payload);
        this.ui.payload.innerHTML = Object.entries(facts).map(([name, value]) => `<span class="${value === original[name] ? '' : 'px-1 rounded bg-rose-500/30 text-rose-100'}">${escapeHtml(`${name}: ${JSON.stringify(value)}`)}</span>`).join('\n');
        this.ui.signature.textContent = SIGNATURE;
        this.ui.check.innerHTML = this.result('bg-slate-950 border-slate-800 text-slate-400', 'The server has not seen this token yet.');
        this.ui.story.textContent = key === 'original'
            ? 'The three parts are joined with dots. The first two are only encoded, not encrypted, so anyone holding the token can read them. (exp is the expiry time, counted in seconds since 1970.)'
            : 'You changed one word in the payload. You could not make a matching signature, because you do not have the server\'s key. Send it and see.';
    }

    result(look, html) {
        return `<div class="p-4 rounded-xl border text-sm leading-relaxed min-h-[6.25rem] break-words ${look}">${html}</div>`;
    }

    send() {
        const { expected } = VERSIONS[this.key];
        const isValid = expected === SIGNATURE;
        const line = (label, value) => `<div>${label} <code class="font-mono break-all">${value}</code></div>`;
        this.ui.check.innerHTML = this.result(isValid ? 'bg-emerald-950/50 border-emerald-600/50 text-emerald-100' : 'bg-rose-950/50 border-rose-600/50 text-rose-100',
            `<strong>${isValid ? '200 OK. The signatures match.' : '401 Unauthorized. The signatures do not match.'}</strong>${line('In the token:', SIGNATURE)}${line('Worked out by the server:', expected)}`);
        this.ui.story.textContent = isValid
            ? 'The server used its key to work out the signature again, and got the same result. Nothing was changed, so it believes the payload. It did not need to look anything up.'
            : 'The server worked out the signature for the changed payload and got something completely different. It refused the token. Reading a token is easy. Changing it without being noticed is not.';
    }
}
