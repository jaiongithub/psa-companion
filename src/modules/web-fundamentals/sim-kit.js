/**
 * Simulator Kit
 * Building blocks shared by the Web Fundamentals simulators: a pretend browser window,
 * a list of the messages it sent, and simple controls. Nothing here uses the network.
 */
import { escapeHtml } from '../../core/quiz-engine.js?v=20261201a';

export { escapeHtml };
export const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

/** Collects every [data-ui] element inside a simulator. */
export function collectUi(host) {
    const ui = {};
    host.querySelectorAll('[data-ui]').forEach(el => { ui[el.dataset.ui] = el; });
    return ui;
}

export const simBox = content => `<div class="rounded-2xl border border-slate-800 bg-[#0b1226] p-4 sm:p-6 space-y-5">${content}</div>`;

export const panel = (title, content, extra = '') => `
    <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 min-w-0 ${extra}">
        <div class="text-sm font-semibold text-slate-200 mb-2">${title}</div>
        ${content}
    </div>`;

/** The "What is happening" line every simulator ends with. */
export const storyBox = (first = '') => `
    <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 min-h-[6rem] sm:min-h-[4.75rem]">
        <div class="text-xs font-semibold text-slate-400 mb-1">What is happening</div>
        <p class="text-sm text-white leading-relaxed" data-ui="story" aria-live="polite">${first}</p>
    </div>`;

/** A browser window. The address and page are filled in by the simulator. */
export const browserWindow = (address, height = 'h-72', page = '') => `
    <div class="rounded-xl overflow-hidden border-2 border-slate-600 bg-white min-w-0">
        <div class="bg-slate-200 px-3 py-2 flex items-center gap-2">
            <span class="hidden sm:flex gap-1.5 shrink-0" aria-hidden="true"><i class="w-3 h-3 rounded-full bg-red-400"></i><i class="w-3 h-3 rounded-full bg-amber-400"></i><i class="w-3 h-3 rounded-full bg-emerald-500"></i></span>
            <div class="flex-1 min-w-0 rounded-full bg-white border border-slate-400 px-3 py-1 text-sm font-mono text-slate-900 truncate" data-ui="address">${escapeHtml(address)}</div>
        </div>
        <div class="${height} overflow-y-auto text-slate-900 relative" data-ui="page" tabindex="0" role="region" aria-label="Web page">${page}</div>
    </div>`;

export const button = (attrs, label, look = 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200') =>
    `<button type="button" ${attrs} class="px-3 py-2 rounded-lg text-sm border transition-colors ${look}">${label}</button>`;

export const PRIMARY = 'bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-slate-950 font-semibold';
export const DANGER = 'bg-rose-700 hover:bg-rose-600 border-rose-500 text-white font-semibold';

/** A row of choices where exactly one is on. */
export class ChoiceRow {
    constructor(host, options, selected, onChange) {
        this.host = host;
        this.options = options;
        this.onChange = onChange;
        this.value = selected;
        host.innerHTML = options.map(([value, label]) => button(`data-value="${value}"`, label)).join('');
        host.querySelectorAll('button').forEach(btn => {
            btn.onclick = () => {
                this.select(btn.dataset.value);
                this.onChange(btn.dataset.value);
            };
        });
        this.select(selected);
    }

    select(value) {
        this.value = value;
        this.host.querySelectorAll('button').forEach(btn => {
            const isOn = btn.dataset.value === value;
            btn.setAttribute('aria-pressed', String(isOn));
            btn.style.background = isOn ? '#0e7490' : '';
            btn.style.borderColor = isOn ? '#22d3ee' : '';
            btn.style.color = isOn ? '#ffffff' : '';
            btn.style.fontWeight = isOn ? '600' : '';
        });
    }
}

/** An on/off switch. */
export class Switch {
    constructor(host, label, isOn, onChange) {
        this.isOn = isOn;
        host.innerHTML = `
            <button type="button" role="switch" class="w-full flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-sm font-semibold text-slate-100">
                <span>${label}</span>
                <span class="flex items-center gap-2"><span data-text class="text-xs w-6"></span><span data-track class="relative w-11 h-6 rounded-full shrink-0"><span data-knob class="absolute top-1 w-4 h-4 rounded-full bg-white transition-all"></span></span></span>
            </button>`;
        this.button = host.querySelector('button');
        this.button.onclick = () => {
            this.isOn = !this.isOn;
            this.render();
            onChange(this.isOn);
        };
        this.render();
    }

    render() {
        this.button.setAttribute('aria-checked', String(this.isOn));
        this.button.querySelector('[data-text]').textContent = this.isOn ? 'On' : 'Off';
        this.button.querySelector('[data-track]').style.background = this.isOn ? '#16a34a' : '#475569';
        this.button.querySelector('[data-knob]').style.left = this.isOn ? '24px' : '4px';
    }
}

const statusColor = status => {
    const first = String(status)[0];
    return { 2: 'text-emerald-300', 3: 'text-cyan-300', 4: 'text-amber-300', 5: 'text-rose-300' }[first] || 'text-slate-300';
};

/**
 * A list of sent messages, like the Network tab in a real browser's developer tools.
 * Click a row to read the full request and response.
 */
export class NetworkPanel {
    constructor(host) {
        this.host = host;
        this.entries = [];
        this.selected = null;
        this.render();
    }

    clear() {
        this.entries = [];
        this.selected = null;
        this.render();
    }

    /** entry: { method, path, status, note?, request, response } */
    add(entry) {
        this.entries.push(entry);
        this.selected = this.entries.length - 1;
        this.render();
    }

    render() {
        const rows = this.entries.map((entry, i) => `
            <button type="button" data-row="${i}" aria-pressed="${i === this.selected}" class="w-full grid grid-cols-[4rem_1fr_auto] gap-2 items-baseline px-2.5 py-1.5 rounded text-left text-sm font-mono ${i === this.selected ? 'bg-cyan-900/60' : 'hover:bg-slate-900'}">
                <span class="text-slate-400">${escapeHtml(entry.method)}</span>
                <span class="text-white truncate">${escapeHtml(entry.path)}</span>
                <span class="${statusColor(entry.status)} font-bold whitespace-nowrap">${escapeHtml(String(entry.status))}${entry.note ? ` <span class="font-normal text-xs text-slate-400">${escapeHtml(entry.note)}</span>` : ''}</span>
            </button>`).join('');
        const entry = this.entries[this.selected];
        const message = (title, text) => `
            <div class="min-w-0">
                <div class="text-xs font-semibold text-slate-400 mb-1">${title}</div>
                <pre class="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-slate-200 whitespace-pre-wrap break-words max-h-56 overflow-y-auto">${escapeHtml(text)}</pre>
            </div>`;

        this.host.innerHTML = `
            <div class="max-h-44 overflow-y-auto -mx-1" data-rows>${rows || '<div class="text-sm text-slate-400 px-1">Nothing sent yet.</div>'}</div>
            ${entry ? `<div class="grid grid-cols-1 gap-3 mt-3">${message('Request: what the browser asked', entry.request)}${message('Response: what the server answered', entry.response)}</div>` : ''}`;
        this.host.querySelectorAll('[data-row]').forEach(btn => {
            btn.onclick = () => {
                this.selected = Number(btn.dataset.row);
                this.render();
            };
        });
        const list = this.host.querySelector('[data-rows]');
        if (this.selected === this.entries.length - 1) list.scrollTop = list.scrollHeight;
    }
}

/**
 * Colored text where each part can be clicked to learn what it does.
 * parts: [{ text, name, what, color, newLine? }]
 */
export class PartExplorer {
    constructor(host, parts) {
        this.host = host;
        this.parts = parts;
        this.selected = 0;
        this.render();
    }

    setParts(parts) {
        this.parts = parts;
        this.selected = 0;
        this.render();
    }

    render() {
        this.host.innerHTML = `
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-sm leading-loose">
                ${this.parts.map((part, i) => `${part.newLine ? '<br>' : ''}<button type="button" data-i="${i}" aria-pressed="${i === this.selected}" class="px-1.5 rounded text-left break-all font-mono" style="color:${part.color};${i === this.selected ? `background:${part.color}33;outline:2px solid ${part.color}` : ''}">${escapeHtml(part.text)}</button>`).join(' ')}
            </div>
            <div class="mt-3 p-4 rounded-xl bg-slate-950 border border-slate-800 min-h-[5.5rem]" aria-live="polite">
                <div class="text-base font-bold text-white">${this.parts[this.selected].name}</div>
                <p class="text-sm text-slate-300 leading-relaxed mt-1">${this.parts[this.selected].what}</p>
            </div>`;
        this.host.querySelectorAll('[data-i]').forEach(btn => {
            btn.onclick = () => {
                this.selected = Number(btn.dataset.i);
                this.render();
                this.host.querySelector(`[data-i="${this.selected}"]`).focus({ preventScroll: true });
            };
        });
    }
}
