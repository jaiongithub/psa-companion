/**
 * Chapter 6 simulators: page layers, who builds the page, the live page (DOM),
 * page storage, origins, a quantity box and practice developer tools.
 * Everything runs in the page; no request is ever sent.
 */
import { escapeHtml, wait, collectUi, simBox, panel, storyBox, browserWindow, button, PRIMARY, ChoiceRow, Switch, NetworkPanel } from './sim-kit.js?v=20261201c';

const PRODUCTS = [
    { id: 1, name: 'Laptop', price: 899, icon: '💻', text: 'Light, quiet and fast.' },
    { id: 2, name: 'Monitor', price: 249, icon: '🖥️', text: 'A sharp 27-inch screen.' },
    { id: 3, name: 'Keyboard', price: 59, icon: '⌨️', text: 'Soft keys, quiet typing.' }
];
const SHOP = 'https://gadgets.example';
const shopBar = '<div class="bg-indigo-700 text-white px-4 py-2.5 font-bold">Gadgets</div>';
const codeBox = (text, isOn = true) => `<pre class="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono whitespace-pre-wrap break-words ${isOn ? 'text-slate-200' : 'text-slate-600 line-through'}">${escapeHtml(text)}</pre>`;
const startOver = button('data-reset', 'Start over');

// =====================================================================
// 1. Three layers of a page
// =====================================================================

const LAYER_FILES = {
    html: ['page.html', '<h1>Laptop</h1>\n<p>$899. Light, quiet and fast.</p>\n<button>Add to cart</button>\n<p>In your cart: <b>0</b></p>'],
    css: ['style.css', 'h1 { color: indigo; }\nbutton { background: green; }'],
    js: ['shop.js', 'button.onclick = () => cart.textContent++;']
};

export class PageLayersSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow(`${SHOP}/laptop`, 'h-72')}
                ${panel('Files the browser uses', `
                    <div class="space-y-2.5">
                        <div><div class="text-sm font-semibold text-slate-100 mb-1">page.html <span class="font-normal text-slate-400">content, always on</span></div>${codeBox(LAYER_FILES.html[1])}</div>
                        <div class="space-y-1"><div data-ui="cssSwitch"></div><div data-ui="cssCode"></div></div>
                        <div class="space-y-1"><div data-ui="jsSwitch"></div><div data-ui="jsCode"></div></div>
                    </div>`)}
            </div>
            <div class="flex flex-wrap gap-2">${startOver}</div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    reset() {
        this.isOn = { css: true, js: true };
        this.count = 0;
        new Switch(this.ui.cssSwitch, 'style.css: the look', true, isOn => this.setLayer('css', isOn));
        new Switch(this.ui.jsSwitch, 'shop.js: the behavior', true, isOn => this.setLayer('js', isOn));
        this.draw();
        this.say('All three files are in use. Press Add to cart, then switch one of the files off.');
    }

    say(text) { this.ui.story.textContent = text; }

    setLayer(layer, isOn) {
        this.isOn[layer] = isOn;
        this.count = 0;
        this.draw();
        this.say({
            css: isOn ? 'The style file is back, and so are the colors and layout.' : 'No style file. The page is plain, but every word is still there, because the words are in the HTML.',
            js: isOn ? 'The script is back. The button works again.' : 'No script. The page looks the same as before. Now press Add to cart.'
        }[layer]);
    }

    draw() {
        this.ui.cssCode.innerHTML = codeBox(LAYER_FILES.css[1], this.isOn.css);
        this.ui.jsCode.innerHTML = codeBox(LAYER_FILES.js[1], this.isOn.js);
        this.ui.page.innerHTML = this.isOn.css
            ? `${shopBar}<div class="p-5 flex gap-5 items-center"><div class="w-24 h-24 shrink-0 rounded-xl bg-indigo-50 flex items-center justify-center text-5xl" aria-hidden="true">💻</div>
                <div class="space-y-2"><div class="text-2xl font-bold text-indigo-700">Laptop</div><p>$899. Light, quiet and fast.</p>
                <button type="button" data-add class="px-4 py-2 rounded-lg bg-emerald-700 text-white font-semibold">Add to cart</button><p>In your cart: <b data-count>${this.count}</b></p></div></div>`
            : `<div class="p-3" style="font-family:serif"><div style="font-size:1.7em;font-weight:700">Laptop</div><p>$899. Light, quiet and fast.</p><button type="button" data-add style="border:1px solid #64748b;background:#e2e8f0;padding:1px 6px;font-size:.85em">Add to cart</button><p>In your cart: <b data-count>${this.count}</b></p></div>`;
        this.ui.page.querySelector('[data-add]').onclick = () => {
            if (!this.isOn.js) {
                this.say('Nothing happens. The button is there, but the code that says what to do on a click never arrived.');
                return;
            }
            this.count++;
            this.ui.page.querySelector('[data-count]').textContent = this.count;
            this.say('The script noticed your click and changed the number on the page. Nothing was sent to the server.');
        };
    }
}

// =====================================================================
// 2. Who builds the page: the server or the browser?
// =====================================================================

export class WhoBuildsSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap gap-2" data-ui="mode"></div>
                <div class="flex flex-wrap gap-2">${button('data-open', 'Open the shop', PRIMARY)}${startOver}</div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="space-y-4 min-w-0">
                    ${browserWindow(SHOP, 'h-52')}
                    <div class="grid grid-cols-2 gap-3 text-sm">
                        <div data-ui="server"></div><div data-ui="browser"></div>
                    </div>
                </div>
                ${panel('Messages sent', '<div data-ui="network" class="lg:h-96 lg:overflow-y-auto" tabindex="0" role="region" aria-label="Messages sent"></div>')}
            </div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        this.network = new NetworkPanel(this.ui.network);
        this.mode = 'server';
        this.run = 0;
        this.choice = new ChoiceRow(this.ui.mode, [['server', 'The server builds each page'], ['browser', 'Single-page application']], 'server', value => {
            this.mode = value;
            this.reset();
        });
        host.querySelector('[data-open]').onclick = () => this.open();
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    say(text) { this.ui.story.textContent = text; }

    reset() {
        this.run++;
        this.network.clear();
        this.ui.address.textContent = SHOP;
        this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center text-sm text-slate-500">Nothing loaded yet</div>';
        this.job('server', 'Waiting');
        this.job('browser', 'Waiting');
        this.say(this.mode === 'server' ? 'Open the shop, then click a product. Watch what the server sends each time.' : 'Same shop, built the other way. Open it, then click a product.');
    }

    job(who, text, isBusy = false) {
        this.ui[who].className = `p-3 rounded-xl border ${isBusy ? 'bg-cyan-950/60 border-cyan-500' : 'bg-slate-950 border-slate-800'}`;
        this.ui[who].innerHTML = `<div class="text-xs font-semibold text-slate-400">${who === 'server' ? 'Server' : 'Browser'}</div><div class="text-slate-100">${text}</div>`;
    }

    message(path, type, body) {
        this.network.add({ method: 'GET', path, status: '200', request: `GET ${path} HTTP/1.1`, response: `HTTP/1.1 200 OK\nContent-Type: ${type}\n\n${body}` });
    }

    /** Waits, then reports whether this is still the newest run. */
    async pause(run, ms = 900) {
        await wait(ms);
        return run === this.run;
    }

    blank(text) {
        this.ui.page.innerHTML = `<div class="h-full flex items-center justify-center text-sm text-slate-500">${text}</div>`;
    }

    drawList() {
        this.ui.address.textContent = `${SHOP}/products`;
        this.ui.page.innerHTML = `${shopBar}<div class="p-3 space-y-1.5">${PRODUCTS.map(p => `<button type="button" data-id="${p.id}" class="w-full flex justify-between px-3 py-2 rounded-lg border border-slate-300 hover:bg-indigo-50 text-sm"><b>${p.icon} ${p.name}</b><span>$${p.price}</span></button>`).join('')}</div>`;
        this.ui.page.querySelectorAll('[data-id]').forEach(btn => { btn.onclick = () => this.open(PRODUCTS[btn.dataset.id - 1]); });
    }

    drawProduct(p) {
        this.ui.address.textContent = `${SHOP}/products/${p.id}`;
        this.ui.page.innerHTML = `${shopBar}<div class="p-4 flex gap-4 items-center"><div class="text-5xl" aria-hidden="true">${p.icon}</div><div><div class="text-lg font-bold">${p.name}, $${p.price}</div><p class="text-sm">${p.text}</p><button type="button" data-back class="mt-2 text-sm text-indigo-700 underline">Back to all products</button></div></div>`;
        this.ui.page.querySelector('[data-back]').onclick = () => this.open();
    }

    async open(product = null) {
        const run = ++this.run;
        const path = product ? `/products/${product.id}` : '/products';
        const show = () => (product ? this.drawProduct(product) : this.drawList());

        if (this.mode === 'server') {
            this.blank('Loading a new page...');
            this.job('browser', 'Waiting');
            this.job('server', 'Reads the data and builds the HTML', true);
            this.say('The browser asks for a page. The server gets the data and builds all of the HTML.');
            if (!await this.pause(run, 1200)) return;
            this.message(path, 'text/html', product ? `<h1>${product.name}, $${product.price}</h1>\n<p>${product.text}</p>\n<a href="/products">Back to all products</a>` : `<h1>Gadgets</h1>\n<ul>\n${PRODUCTS.map(p => `  <li><a href="/products/${p.id}">${p.name}</a> $${p.price}</li>`).join('\n')}\n</ul>`);
            show();
            this.job('server', 'Done');
            this.job('browser', 'Draws the finished page');
            this.say(product ? 'Another whole page arrived, heading and all. Every click works like this.' : 'A finished page arrived, and the browser only had to draw it. Now click a product.');
            return;
        }

        const isFirstVisit = this.network.entries.length === 0;
        if (isFirstVisit) {
            this.message('/', 'text/html', '<div id="app"></div>\n<script src="/app.js"></script>');
            this.blank('(an empty page)');
            this.job('server', 'Sends a small file');
            this.job('browser', 'Reads it', true);
            this.say('The first page is almost empty. It has one empty box and the name of a script.');
            if (!await this.pause(run, 1800)) return;
            this.message('/app.js', 'text/javascript', '// Code that asks for data\n// and draws every screen');
            this.say('The script arrived. It will build every screen from now on.');
            if (!await this.pause(run, 1500)) return;
        }
        this.job('server', 'Looks up the data', true);
        this.job('browser', 'The script is waiting');
        if (!await this.pause(run)) return;
        this.message(`/api${path}`, 'application/json', JSON.stringify(product ? { id: product.id, name: product.name, price: product.price, text: product.text } : PRODUCTS.map(({ id, name, price }) => ({ id, name, price })), null, 1));
        show();
        this.job('server', 'Done');
        this.job('browser', 'The script builds the screen', true);
        this.say(product ? 'Only a little data arrived. The script used it to change the screen, and the page never reloaded.' : 'The server sent data, not a page. The script turned it into the list you see. Now click a product.');
    }
}

// =====================================================================
// 3. The live page (DOM)
// =====================================================================

const DOM_START = '<h1>Gadgets</h1><p id="price">Laptop: $899</p><ul><li>Monitor</li><li>Keyboard</li></ul><button>Buy</button>';
const DOM_SOURCE = '<h1>Gadgets</h1>\n<p id="price">Laptop: $899</p>\n<ul>\n  <li>Monitor</li>\n  <li>Keyboard</li>\n</ul>\n<button>Buy</button>';
const DOM_LINES = [
    { code: 'heading.textContent = "Big Sale"', run: root => { const el = root.querySelector('h1'); el.textContent = 'Big Sale'; return el; }, story: 'The script changed the words inside the heading. The heading on the screen changed at once.' },
    { code: 'price.style.color = "green"', run: root => { const el = root.querySelector('p'); el.style.color = 'green'; return el; }, story: 'The script added a style to one element. Scripts can change the look as well as the words.' },
    { code: 'list.append(newItem)', run: root => { const el = document.createElement('li'); el.textContent = 'Mouse'; root.querySelector('ul').append(el); return el; }, story: 'The script made a new element and put it at the end of the list. It was never in the HTML the server sent.' },
    { code: 'button.remove()', run: root => { root.querySelector('button').remove(); return null; }, story: 'The script removed the button. It is gone from the tree, so it is gone from the screen.' }
];

export class DomSim {
    constructor(host) {
        this.host = host;
        host.innerHTML = simBox(`
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">Run a line of code:</div>
                <div class="flex flex-wrap gap-2">${DOM_LINES.map((line, i) => button(`data-line="${i}"`, `<code class="font-mono text-emerald-300">${escapeHtml(line.code)}</code>`)).join('')}${startOver}</div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                ${browserWindow(SHOP, 'h-64')}
                ${panel('The live page (DOM)', '<div data-ui="tree" class="font-mono text-sm leading-relaxed"></div>')}
                ${panel('The HTML the server sent', `<pre class="font-mono text-sm leading-relaxed whitespace-pre-wrap text-slate-300">${escapeHtml(DOM_SOURCE)}</pre>`)}
            </div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelectorAll('[data-line]').forEach(btn => { btn.onclick = () => this.runLine(btn); });
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    reset() {
        this.ui.page.innerHTML = '<div data-root class="p-5 space-y-2.5 [&_h1]:text-2xl [&_h1]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_button]:px-4 [&_button]:py-1.5 [&_button]:rounded-lg [&_button]:bg-indigo-700 [&_button]:text-white"></div>';
        this.root = this.ui.page.querySelector('[data-root]');
        this.root.innerHTML = DOM_START;
        this.host.querySelectorAll('[data-line]').forEach(btn => {
            btn.disabled = false;
            btn.style.opacity = 1;
        });
        this.drawTree(null);
        this.ui.story.textContent = 'The browser has read the HTML and built this tree from it. For now they match.';
    }

    runLine(btn) {
        const line = DOM_LINES[btn.dataset.line];
        this.drawTree(line.run(this.root));
        btn.disabled = true;
        btn.style.opacity = 0.45;
        const isLast = [...this.host.querySelectorAll('[data-line]')].every(b => b.disabled);
        this.ui.story.textContent = line.story + (isLast ? ' Now compare the live page with the HTML the server sent. The HTML has not changed at all.' : '');
    }

    /** Draws the real elements in the page above, one row per element. */
    drawTree(changed) {
        const rows = [];
        const walk = (el, depth) => {
            const attributes = [...el.attributes].map(a => ` ${a.name}="${a.value}"`).join('');
            const text = el.children.length ? '' : ` <span class="text-slate-100">${escapeHtml(el.textContent)}</span>`;
            rows.push(`<div class="px-1.5 rounded break-words ${el === changed ? 'bg-emerald-400/20 outline outline-1 outline-emerald-400' : ''}" style="margin-left:${depth}rem"><span class="text-cyan-300">${escapeHtml(el.tagName.toLowerCase() + attributes)}</span>${text}</div>`);
            [...el.children].forEach(child => walk(child, depth + 1));
        };
        rows.push('<div class="px-1.5 text-slate-400">page</div>');
        [...this.root.children].forEach(el => walk(el, 1));
        this.ui.tree.innerHTML = rows.join('');
    }
}

// =====================================================================
// 4. Local storage and session storage
// =====================================================================

export class PageStorageSim {
    constructor(host) {
        this.host = host;
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2" data-ui="tabs"></div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow(SHOP, 'h-60')}
                <div class="space-y-3 min-w-0">
                    <div data-ui="local"></div>
                    <div data-ui="session"></div>
                </div>
            </div>
            <div class="flex flex-wrap gap-2">
                ${button('data-act="reload"', 'Reload this tab')}${button('data-act="newTab"', 'Open the shop in a new tab')}${button('data-act="closeTab"', 'Close this tab')}${button('data-act="restart"', 'Close the browser, open it again')}${startOver}
            </div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelectorAll('[data-act]').forEach(btn => { btn.onclick = () => this[btn.dataset.act](); });
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    reset() {
        this.local = {};
        this.tabs = [{ number: 1, session: {} }];
        this.current = 0;
        this.nextNumber = 2;
        this.draw('Save the color theme and a half-written review. Then see how long each one lasts.');
    }

    get tab() { return this.tabs[this.current]; }

    draw(story) {
        const isDark = this.local.theme === 'dark';
        const hasDraft = Boolean(this.tab.session.draft);
        this.ui.tabs.innerHTML = this.tabs.map((tab, i) => `<button type="button" data-tab="${i}" aria-pressed="${i === this.current}" class="px-4 py-2 rounded-t-lg text-sm border-b-2 ${i === this.current ? 'bg-slate-200 text-slate-900 font-semibold border-cyan-400' : 'bg-slate-800 text-slate-300 border-transparent'}">Tab ${tab.number}: Gadgets</button>`).join('');
        this.ui.tabs.querySelectorAll('[data-tab]').forEach(btn => {
            btn.onclick = () => {
                this.current = Number(btn.dataset.tab);
                this.draw(`This is tab ${this.tab.number}. Local storage is the same in every tab. Session storage is this tab's own.`);
            };
        });

        this.ui.page.innerHTML = `
            <div class="h-full ${isDark ? 'bg-slate-900 text-white' : 'bg-white'}">${shopBar}
                <div class="p-4 space-y-3 text-sm">
                    <button type="button" data-save="theme" class="px-3 py-2 rounded-lg bg-indigo-700 text-white font-semibold">${isDark ? 'Use the light theme' : 'Use the dark theme'}</button>
                    <div><div class="mb-1">Your review of the laptop:</div><div class="p-2.5 rounded-lg border border-slate-400 ${hasDraft ? '' : 'opacity-60'}">${hasDraft ? 'Great screen, but the fan is' : '(empty)'}</div></div>
                    <button type="button" data-save="draft" class="px-3 py-2 rounded-lg bg-slate-200 text-slate-900 font-semibold">${hasDraft ? 'Clear the review' : 'Type half a review'}</button>
                </div>
            </div>`;
        this.ui.page.querySelector('[data-save="theme"]').onclick = () => {
            if (isDark) delete this.local.theme;
            else this.local.theme = 'dark';
            this.draw(isDark ? 'The script removed the theme from local storage.' : 'The script saved theme = dark in local storage. Every tab of this shop can read it.');
        };
        this.ui.page.querySelector('[data-save="draft"]').onclick = () => {
            if (hasDraft) delete this.tab.session.draft;
            else this.tab.session.draft = 'Great screen, but the fan is';
            this.draw(hasDraft ? 'The script removed the review from session storage.' : 'The script saved your review in session storage. It belongs to this tab only.');
        };

        const store = (title, note, values, color) => `
            <div class="p-4 rounded-xl bg-slate-950 border ${color}">
                <div class="text-sm font-semibold text-slate-100">${title}</div>
                <div class="text-xs text-slate-400 mb-2">${note}</div>
                <div class="text-sm font-mono text-amber-200 break-words">${Object.entries(values).map(([k, v]) => `${k} = ${v}`).join('<br>') || '<span class="text-slate-500">(empty)</span>'}</div>
            </div>`;
        this.ui.local.innerHTML = store('Local storage', 'gadgets.example, shared by all its tabs', this.local, 'border-emerald-600');
        this.ui.session.innerHTML = store(`Session storage of tab ${this.tab.number}`, 'gadgets.example, this tab only', this.tab.session, 'border-purple-600');
        this.ui.story.textContent = story;
    }

    reload() {
        this.draw('The page loaded again from the start. Both stores survived, so the script could put everything back.');
    }

    newTab() {
        if (this.tabs.length === 3) {
            this.draw('Three tabs are enough for this practice browser. Close one first.');
            return;
        }
        this.tabs.push({ number: this.nextNumber++, session: {} });
        this.current = this.tabs.length - 1;
        this.draw(this.local.theme ? 'A new tab. The theme came along, because local storage is shared. Session storage starts empty.' : 'A new tab. Its session storage starts empty.');
    }

    closeTab() {
        const hadDraft = Boolean(this.tab.session.draft);
        const lost = hadDraft ? 'The review went with the tab, because session storage belongs to it.' : 'The tab\'s session storage went with it.';
        this.tabs.splice(this.current, 1);
        if (this.tabs.length === 0) this.tabs.push({ number: this.nextNumber++, session: {} });
        this.current = this.tabs.length - 1;
        this.draw(`Tab closed. ${lost}${this.local.theme ? ' The theme is still in local storage.' : ''} You are now in tab ${this.tab.number}.`);
    }

    restart() {
        this.tabs = [{ number: 1, session: {} }];
        this.current = 0;
        this.nextNumber = 2;
        this.draw(this.local.theme ? 'The browser started again. Session storage is gone. The theme is still here, and would be next month too.' : 'The browser started again. Session storage is gone. Anything in local storage would still be here.');
    }
}

// =====================================================================
// 5. Same origin or not?
// =====================================================================

const PAGE_URL = 'https://www.shop.example/hats';
const ORIGIN_TESTS = [
    ['https://www.shop.example/cart', 'Same origin. Only the path is different, and the path is not part of an origin.'],
    ['https://www.shop.example:443/hats', 'Same origin. 443 is the usual port for https, so writing it changes nothing.'],
    ['http://www.shop.example/hats', 'Different origin. The scheme is http, not https, and that changes the usual port too.'],
    ['https://api.shop.example/hats', 'Different origin. The same company may own both, but the hosts are not the same.'],
    ['https://www.shop.example:8443/hats', 'Different origin. Another port may lead to a completely different program.'],
    ['https://www.shop.example.evil.test/hats', 'Different origin. The name only begins like the shop\'s. This host belongs to evil.test.']
];

const originParts = address => {
    const url = new URL(address);
    return [['Scheme', url.protocol.slice(0, -1)], ['Host', url.hostname], ['Port', url.port || { 'https:': '443', 'http:': '80' }[url.protocol]]];
};

export class OriginSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-300">A script is running on <code class="font-mono text-cyan-300 break-all">${PAGE_URL}</code>. Choose an address it wants to read from:</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 [&_button]:font-mono [&_button]:text-left [&_button]:break-all" data-ui="choices"></div>
            <div class="rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto"><table class="w-full text-xs sm:text-sm text-left"><thead class="text-xs text-slate-400"><tr><th class="px-2 sm:px-4 py-2 font-semibold">Part</th><th class="px-2 sm:px-4 py-2 font-semibold">This page</th><th class="px-2 sm:px-4 py-2 font-semibold">The other address</th><th class="px-2 sm:px-4 py-2 font-semibold">Match?</th></tr></thead><tbody data-ui="rows"></tbody></table></div>
            <div data-ui="verdict" class="p-4 rounded-xl border text-sm leading-relaxed min-h-[4rem]" aria-live="polite"></div>`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.choices, ORIGIN_TESTS.map(([address], i) => [String(i), address]), '0', value => this.draw(ORIGIN_TESTS[value]));
        this.draw(ORIGIN_TESTS[0]);
    }

    draw([address, why]) {
        const mine = originParts(PAGE_URL);
        const theirs = originParts(address);
        const matches = mine.map(([, value], i) => value === theirs[i][1]);
        const isSame = matches.every(Boolean);
        this.ui.rows.innerHTML = mine.map(([part, value], i) => `
            <tr class="border-t border-slate-800"><th class="px-2 sm:px-4 py-2 font-semibold text-slate-200">${part}</th><td class="px-2 sm:px-4 py-2 font-mono break-all text-slate-300">${value}</td><td class="px-2 sm:px-4 py-2 font-mono break-all ${matches[i] ? 'text-slate-300' : 'text-rose-300'}">${theirs[i][1]}</td><td class="px-2 sm:px-4 py-2 font-semibold ${matches[i] ? 'text-emerald-300' : 'text-rose-300'}">${matches[i] ? '✓ yes' : '✗ no'}</td></tr>`).join('');
        this.ui.verdict.className = `p-4 rounded-xl border text-sm leading-relaxed min-h-[4rem] ${isSame ? 'bg-emerald-950/50 border-emerald-600/50 text-emerald-100' : 'bg-rose-950/50 border-rose-600/50 text-rose-100'}`;
        this.ui.verdict.innerHTML = `<strong>${isSame ? 'The script may read the reply.' : 'The browser keeps the reply from the script, unless the other site allows it.'}</strong> ${why}`;
    }
}

// =====================================================================
// 6. A rule that lives in the page
// =====================================================================

const FIRST_LIMIT = 10;
const NEW_LIMIT = 500;

export class QuantitySim {
    constructor(host) {
        this.host = host;
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow(`${SHOP}/products/1`, 'h-64')}
                <div class="space-y-4 min-w-0">
                    ${panel('The page\'s code, on your computer', `<div class="font-mono text-sm text-slate-300 leading-relaxed break-words">&lt;input type="number"<br>&nbsp;&nbsp;min="1" <span data-ui="limit"></span>&gt;</div><div class="mt-3" data-ui="edit"></div>`)}
                    ${panel('What left the browser', '<pre data-ui="sent" class="font-mono text-sm whitespace-pre-wrap break-words min-h-[6.5rem]"></pre>')}
                </div>
            </div>
            <div class="flex flex-wrap gap-2">${startOver}</div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    say(text) { this.ui.story.textContent = text; }

    reset() {
        this.limit = FIRST_LIMIT;
        this.ui.page.innerHTML = `${shopBar}
            <form novalidate class="p-4 space-y-3">
                <div class="font-bold text-lg">💻 Laptop, $899</div>
                <label class="block text-sm">How many? <input name="quantity" type="text" inputmode="numeric" autocomplete="off" value="${NEW_LIMIT}" class="ml-2 w-24 px-3 py-1.5 rounded-lg border border-slate-400 bg-white" /></label>
                <button class="px-4 py-2 rounded-lg bg-emerald-700 text-white font-semibold">Order</button>
                <p data-error class="text-sm text-rose-700 font-semibold min-h-[1.25rem]" role="alert"></p>
            </form>`;
        this.ui.page.querySelector('form').onsubmit = e => {
            e.preventDefault();
            this.order();
        };
        this.ui.sent.textContent = '(nothing yet)';
        this.ui.sent.style.color = '#94a3b8';
        this.drawRule();
        this.say(`Someone wants ${NEW_LIMIT} laptops. Press Order and see what the page says.`);
    }

    drawRule() {
        const isChanged = this.limit !== FIRST_LIMIT;
        this.ui.limit.className = `px-1 rounded font-bold ${isChanged ? 'bg-rose-500/25 text-rose-200' : 'bg-emerald-500/20 text-emerald-200'}`;
        this.ui.limit.textContent = `max="${this.limit}"`;
        this.ui.edit.innerHTML = button('data-edit', isChanged ? `Put the rule back to ${FIRST_LIMIT}` : `Change ${FIRST_LIMIT} to ${NEW_LIMIT}`);
        this.ui.edit.querySelector('[data-edit]').onclick = () => {
            this.limit = isChanged ? FIRST_LIMIT : NEW_LIMIT;
            this.ui.page.querySelector('[data-error]').textContent = '';
            this.drawRule();
            this.say(isChanged ? 'The rule is back. The page will refuse large orders again, until someone changes it.' : 'You edited your own copy of the page. The server does not know. Press Order again.');
        };
    }

    order() {
        const text = this.ui.page.querySelector('input').value.trim().slice(0, 12);
        const quantity = Number(text);
        const error = this.ui.page.querySelector('[data-error]');
        if (!/^\d+$/.test(text) || quantity < 1 || quantity > this.limit) {
            error.textContent = `Please enter a number from 1 to ${this.limit}.`;
            this.ui.sent.textContent = '(nothing: the page stopped the order)';
            this.ui.sent.style.color = '#94a3b8';
            this.say('The page checked the box and refused. No message was sent, so the server never heard about it.');
            return;
        }
        error.textContent = '';
        this.ui.sent.textContent = `POST /orders HTTP/1.1\nHost: gadgets.example\nContent-Type: application/json\n\n${JSON.stringify({ product: 1, quantity })}`;
        this.ui.sent.style.color = quantity > FIRST_LIMIT ? '#fda4af' : '#6ee7b7';
        this.say(quantity > FIRST_LIMIT
            ? `The page agreed, so an order for ${quantity} laptops is on its way. Only the server can stop it now. Chapter 7 shows what it does.`
            : 'An ordinary order. For honest visitors the page\'s rule is a helpful reminder.');
    }
}

// =====================================================================
// 7. Practice developer tools
// =====================================================================

const TOOL_TABS = [
    ['elements', 'Elements', ['<h1>Gadgets</h1>', '<form action="/search">', '  <input name="q" placeholder="Search">', '</form>', '<img src="/laptop.jpg" alt="Laptop">']],
    ['console', 'Console', ['Shop started', 'Error: reviews is not defined (shop.js, line 42)']],
    ['network', 'Network', ['GET   /            200', 'GET   /shop.js     200', 'GET   /laptop.jpg  404', 'POST  /login       401']],
    ['application', 'Application', ['Cookies         session = s7k2', 'Local storage   theme = dark']]
];
const TOOL_QUESTIONS = [
    { question: 'The laptop picture is missing. Did the server send it?', tab: 'network', line: 2, why: 'The request for /laptop.jpg got a 404. The server has no file at that address.' },
    { question: 'The box says "Search". What name does the form send the text under?', tab: 'elements', line: 2, why: 'The input has name="q", so the text is sent as q.' },
    { question: 'The reviews never appear. Did a script fail?', tab: 'console', line: 1, why: 'The script stopped with an error, and the Console says where.' },
    { question: 'The shop remembers your dark theme. Where did it save that?', tab: 'application', line: 1, why: 'It is in local storage, under the name theme.' },
    { question: 'You tried to sign in. Which status code came back?', tab: 'network', line: 3, why: '/login answered 401: the server does not know who you are.' }
];

export class DevToolsSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="p-4 rounded-xl bg-slate-950 border border-cyan-800 min-h-[5.5rem]">
                <div class="text-xs font-semibold text-slate-400 mb-1" data-ui="count"></div>
                <div class="text-base font-bold text-white" data-ui="question"></div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-5 gap-4">
                <div class="lg:col-span-2 min-w-0">${browserWindow(SHOP, 'h-60', `${shopBar}<div class="p-4 space-y-3 text-sm"><div class="px-3 py-2 rounded-lg border border-slate-400 text-slate-500">Search</div><div class="flex items-center gap-3"><div class="w-24 h-20 border border-dashed border-slate-400 flex items-center justify-center text-xs text-slate-500">Laptop</div><b>Laptop, $899</b></div><div class="text-slate-500">Reviews: loading...</div></div>`)}</div>
                <div class="lg:col-span-3 rounded-xl overflow-hidden border-2 border-slate-600 bg-slate-950 min-w-0">
                    <div class="flex flex-wrap bg-slate-800">${TOOL_TABS.map(([id, label]) => `<button type="button" data-tab="${id}" class="px-3.5 py-2.5 text-sm font-semibold border-b-2">${label}</button>`).join('')}</div>
                    <div data-ui="lines" class="p-3 space-y-1 font-mono text-sm min-h-[13rem]"></div>
                </div>
            </div>
            ${storyBox()}
            <div class="flex flex-wrap gap-2">${button('data-next', 'Next question', PRIMARY)}${startOver}</div>`);
        this.host = host;
        this.ui = collectUi(host);
        this.nextButton = host.querySelector('[data-next]');
        host.querySelectorAll('[data-tab]').forEach(btn => { btn.onclick = () => this.pick(btn.dataset.tab); });
        this.nextButton.onclick = () => this.ask(this.index + 1);
        host.querySelector('[data-reset]').onclick = () => this.ask(0);
        this.ask(0);
    }

    ask(index) {
        this.index = index;
        this.isSolved = false;
        this.ui.count.textContent = `Question ${index + 1} of ${TOOL_QUESTIONS.length}`;
        this.ui.question.textContent = TOOL_QUESTIONS[index].question;
        this.ui.story.textContent = 'Click the tab that can answer the question.';
        this.openTab(null);
        this.drawNext();
    }

    drawNext() {
        const canGoOn = this.isSolved && this.index < TOOL_QUESTIONS.length - 1;
        this.nextButton.disabled = !canGoOn;
        this.nextButton.style.opacity = canGoOn ? 1 : 0.35;
    }

    openTab(id, highlight = -1) {
        this.host.querySelectorAll('[data-tab]').forEach(btn => {
            const isOpen = btn.dataset.tab === id;
            btn.setAttribute('aria-pressed', String(isOpen));
            btn.style.borderColor = isOpen ? '#22d3ee' : 'transparent';
            btn.style.color = isOpen ? '#ffffff' : '#cbd5e1';
        });
        const tab = TOOL_TABS.find(([key]) => key === id);
        this.ui.lines.innerHTML = tab
            ? tab[2].map((text, i) => `<div class="px-2 py-1 rounded whitespace-pre-wrap break-words ${i === highlight ? 'bg-emerald-400/20 outline outline-1 outline-emerald-400 text-emerald-100' : /Error|40\d$/.test(text) ? 'text-rose-300' : 'text-slate-200'}">${escapeHtml(text)}</div>`).join('')
            : '<div class="px-2 py-1 font-sans text-slate-400">No tab is open yet.</div>';
    }

    pick(id) {
        const { tab, line, why } = TOOL_QUESTIONS[this.index];
        if (this.isSolved) {
            this.openTab(id, id === tab ? line : -1);
            return;
        }
        this.isSolved = id === tab;
        this.openTab(id, this.isSolved ? line : -1);
        const isLast = this.index === TOOL_QUESTIONS.length - 1;
        this.ui.story.textContent = this.isSolved
            ? `Yes. ${why}${isLast ? ' That was the last question. Now try the same tabs in your own browser.' : ''}`
            : 'Not here. Read what this tab shows, then try another one.';
        this.drawNext();
    }
}
