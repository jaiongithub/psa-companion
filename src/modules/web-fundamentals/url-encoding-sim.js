/**
 * URL Encoding Simulator
 * A shop search that goes wrong when special characters are left as they are.
 * The address is read by the browser's own URL parser, so results match real behavior. Nothing is sent.
 */
import { escapeHtml } from '../../core/quiz-engine.js?v=20261201a';

const SEARCH_PAGE = 'https://www.shop.example/search?q=';
const PRODUCTS = ['Salt & Pepper Set', 'Sea Salt', 'Salt Lamp', 'C# for Beginners', 'C Programming Book', 'Vitamin C', '1+1=2 Math Poster', 'R&D Guide'];
const EXAMPLES = ['salt & pepper', 'C# for beginners', '1+1=2', 'R&D guide'];
const CHARACTER_NOTES = {
    '&': 'starts the next detail',
    '#': 'starts the part that stays in the browser',
    '+': 'means a space in a query',
    '%': 'starts a code',
    '=': 'separates a name from its value',
    '?': 'starts the query',
    '/': 'separates parts of the path',
    ' ': 'is not allowed in an address'
};

/** encodeURIComponent throws on half of an emoji, which can appear while typing. */
function encodeText(text) {
    try {
        return encodeURIComponent(text);
    } catch (e) {
        return encodeURIComponent(text.replace(/[\uD800-\uDFFF]/g, ''));
    }
}

export class UrlEncodingSim {
    constructor(host) {
        this.host = host;
        this.text = EXAMPLES[0];
        this.encode = false;
        this.mount();
        this.render();
    }

    mount() {
        this.host.innerHTML = `
            <div class="rounded-2xl border border-slate-800 bg-[#0b1226] p-4 sm:p-6 space-y-5">
                <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
                    <div>
                        <label for="encoding-search" class="block text-sm font-semibold text-slate-200 mb-1.5">Search the shop</label>
                        <input id="encoding-search" type="text" maxlength="40" autocomplete="off" spellcheck="false" class="w-full px-4 py-2.5 rounded-lg bg-white text-slate-900 text-base border-2 border-slate-400 focus:border-purple-500 outline-none" />
                    </div>
                    <button type="button" data-ui="toggle" role="switch" class="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm font-semibold text-slate-100">
                        <span class="relative w-11 h-6 rounded-full transition-colors" data-ui="track"><span class="absolute top-1 w-4 h-4 rounded-full bg-white transition-all" data-ui="knob"></span></span>
                        <span data-ui="toggleText"></span>
                    </button>
                </div>
                <div class="flex flex-wrap gap-2" data-ui="examples">
                    ${EXAMPLES.map((text, i) => `<button type="button" data-example="${i}" class="px-3 py-2 rounded-lg text-sm bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200">${escapeHtml(text)}</button>`).join('')}
                </div>

                <div>
                    <div class="text-sm font-semibold text-slate-200 mb-2">Letter by letter</div>
                    <div class="flex flex-wrap items-start content-start gap-1.5 min-h-[3.25rem]" data-ui="tiles"></div>
                </div>

                <div>
                    <div class="text-sm font-semibold text-slate-200 mb-1.5">The address your browser uses</div>
                    <div class="px-4 py-2.5 rounded-lg bg-white text-slate-900 text-sm font-mono break-all" data-ui="address"></div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div class="p-4 rounded-xl bg-slate-950 border border-slate-800">
                        <div class="text-sm font-semibold text-slate-200 mb-2">How the server reads it</div>
                        <div class="space-y-1.5" data-ui="reading"></div>
                    </div>
                    <div class="p-4 rounded-xl bg-slate-950 border border-slate-800">
                        <div class="text-sm font-semibold text-slate-200 mb-2">Search results</div>
                        <div class="space-y-1.5" data-ui="results"></div>
                    </div>
                </div>
                <p class="p-4 rounded-xl text-sm leading-relaxed border" data-ui="verdict" aria-live="polite"></p>
            </div>`;

        this.ui = {};
        this.host.querySelectorAll('[data-ui]').forEach(el => { this.ui[el.dataset.ui] = el; });
        this.input = this.host.querySelector('#encoding-search');
        this.input.oninput = () => {
            this.text = this.input.value;
            this.render();
        };
        this.ui.toggle.onclick = () => {
            this.encode = !this.encode;
            this.render(true);
        };
        this.host.querySelectorAll('[data-example]').forEach(btn => {
            btn.onclick = () => {
                this.text = EXAMPLES[Number(btn.dataset.example)];
                this.encode = false;
                this.render();
            };
        });
    }

    render(animate = false) {
        if (this.input.value !== this.text) this.input.value = this.text;
        this.ui.toggle.setAttribute('aria-checked', String(this.encode));
        this.ui.toggleText.textContent = `Encoding is ${this.encode ? 'on' : 'off'}`;
        this.ui.track.style.background = this.encode ? '#16a34a' : '#475569';
        this.ui.knob.style.left = this.encode ? '24px' : '4px';

        const url = new URL(SEARCH_PAGE + (this.encode ? encodeText(this.text) : this.text));
        const details = [...url.searchParams];
        const wanted = this.text.trim();
        const received = (url.searchParams.get('q') || '').trim();
        const isRight = received === wanted;

        this.renderTiles(animate);
        this.ui.address.innerHTML = `<span class="text-slate-500">${escapeHtml(SEARCH_PAGE.slice(8))}</span><b>${escapeHtml((url.search + url.hash).slice(3))}</b>`;

        const row = (name, value, note) => `
            <div class="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span class="font-mono text-purple-300">${escapeHtml(name)}</span><span class="text-slate-500">=</span>
                <span class="font-mono text-white break-all">${value === '' ? '<span class="text-slate-500">(empty)</span>' : escapeHtml(value)}</span>
                ${note ? `<span class="text-rose-300 text-xs">${note}</span>` : ''}
            </div>`;
        this.ui.reading.innerHTML = details.map(([name, value], i) => row(name.trim() || '(no name)', value, i > 0 ? 'treated as a separate detail' : '')).join('')
            + (url.hash ? `<div class="text-sm text-rose-300">Never arrived: <span class="font-mono break-all">${escapeHtml(url.hash)}</span></div>` : '');

        const found = received ? PRODUCTS.filter(name => name.toLowerCase().includes(received.toLowerCase())) : [];
        this.ui.results.innerHTML = `<div class="text-sm text-slate-400">Looking for "${escapeHtml(received)}"</div>`
            + (found.map(name => `<div class="text-sm text-white">• ${escapeHtml(name)}</div>`).join('') || '<div class="text-sm text-slate-300">Nothing found</div>');

        this.ui.verdict.className = `p-4 rounded-xl text-sm leading-relaxed border ${isRight ? 'bg-emerald-950/50 border-emerald-600/50 text-emerald-100' : 'bg-rose-950/50 border-rose-600/50 text-rose-100'}`;
        this.ui.verdict.textContent = this.verdict(isRight, wanted, received);
    }

    verdict(isRight, wanted, received) {
        if (!wanted) return 'Type something to search for.';
        if (!isRight) return `You searched for "${wanted}", but the server understood "${received}". Some of your characters have a special job in an address. Turn encoding on to fix it.`;
        return this.encode
            ? 'The server understood exactly what you typed. Each special character was sent as a code, and the server turned it back.'
            : 'The server understood you, because nothing here breaks the address. Try one of the examples above.';
    }

    renderTiles(animate) {
        this.ui.tiles.innerHTML = [...this.text].map((char, i) => {
            const code = encodeText(char);
            const isSpecial = code !== char;
            const shown = this.encode && isSpecial ? code : char === ' ' ? '␣' : char;
            const note = CHARACTER_NOTES[char];
            const look = !isSpecial ? 'bg-slate-800 text-slate-200' : this.encode ? 'bg-emerald-700 text-white' : 'bg-rose-800 text-white';
            return `<span data-tile="${i}" ${note ? `title="${escapeHtml(char)} ${note}"` : ''} class="px-2.5 py-2 rounded-md font-mono text-base font-bold ${look}">${escapeHtml(shown)}</span>`;
        }).join('');

        if (!animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        [...this.ui.tiles.children].forEach((tile, i) => {
            if (tile.classList.contains('bg-slate-800')) return;
            tile.animate([{ transform: 'rotateX(90deg)' }, { transform: 'rotateX(0)' }], { duration: 350, delay: i * 40, fill: 'backwards', easing: 'ease-out' });
        });
    }
}
