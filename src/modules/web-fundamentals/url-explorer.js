/**
 * URL Explorer
 * A pretend browser and shop. Changing the address changes the page, or breaks it, as a real browser would.
 * Everything runs in the page; no address typed here is ever contacted.
 */
import { escapeHtml } from '../../core/quiz-engine.js?v=20261201a';

const START_URL = 'https://www.shop.example:443/shoes?sort=price#products';
const SHOP_HOST = 'www.shop.example';

const PRODUCTS = {
    '/shoes': { title: 'Shoes', color: '#2563eb', items: [['Hiking Boots', 90, 'brown'], ['Canvas Sneakers', 35, 'blue'], ['Running Shoes', 60, 'green']] },
    '/hats': { title: 'Hats', color: '#b45309', items: [['Sun Hat', 25, 'yellow'], ['Wool Beanie', 18, 'blue'], ['Baseball Cap', 22, 'red']] },
    '/bags': { title: 'Bags', color: '#047857', items: [['Backpack', 55, 'green'], ['Tote Bag', 20, 'brown'], ['Gym Bag', 40, 'blue']] }
};
const SWATCH = { brown: '#92400e', blue: '#2563eb', green: '#16a34a', yellow: '#eab308', red: '#dc2626' };

const PART_INFO = {
    scheme: { name: 'Scheme', look: 'bg-cyan-700', what: 'How to talk to the site. https:// is private and scrambled. http:// is not.', who: 'Your browser' },
    subdomain: { name: 'Subdomain', look: 'bg-teal-700', what: 'A named section of a site. www is the usual one. Others might be mail, shop or api.', who: 'DNS' },
    domain: { name: 'Domain name', look: 'bg-emerald-700', what: 'The name someone registered for the site. No two sites can have the same one.', who: 'DNS' },
    port: { name: 'Port', look: 'bg-amber-700', what: 'Which door to use on the server. https normally uses 443 and http uses 80, so browsers hide those.', who: 'The server\'s computer' },
    path: { name: 'Path', look: 'bg-blue-700', what: 'Which page or file you want.', who: 'The web app' },
    query: { name: 'Query', look: 'bg-purple-700', what: 'Extra details for the page. It starts with ?, each detail is name=value, and & separates them.', who: 'The web app' },
    fragment: { name: 'Fragment', look: 'bg-rose-700', what: 'Which spot on the page to scroll to. It is never sent to the server.', who: 'Only your browser' }
};

const EXPERIMENTS = [
    { label: 'Go to hats', apply: url => { url.pathname = '/hats'; url.hash = 'products'; } },
    { label: 'Show only blue things', apply: url => { url.searchParams.set('color', 'blue'); url.hash = 'products'; } },
    { label: 'Jump to reviews', apply: url => { url.hash = 'reviews'; } },
    { label: 'Jump to products', apply: url => { url.hash = 'products'; } },
    { label: 'Ask for a page that is not there', apply: url => { url.pathname = '/spaceships'; } },
    { label: 'Use a wrong door', apply: url => { url.port = '9999'; } },
    { label: 'Misspell the site name', apply: url => { url.hostname = 'www.shpo.example'; } },
    { label: 'Use http instead of https', replace: 'http://www.shop.example/shoes?sort=price' }
];

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

export class UrlExplorer {
    constructor(host) {
        this.host = host;
        this.current = null;
        this.visit = 0;
        this.mount();
        this.open(START_URL, { quiet: true });
    }

    mount() {
        this.host.innerHTML = `
            <div class="rounded-2xl border border-slate-800 bg-[#0b1226] p-4 sm:p-6 space-y-5">
                <div class="rounded-xl overflow-hidden border-2 border-slate-600 bg-white">
                    <form class="bg-slate-200 px-3 py-2.5 flex items-center gap-2" data-ui="form">
                        <span class="hidden sm:flex gap-1.5 shrink-0" aria-hidden="true"><i class="w-3 h-3 rounded-full bg-red-400"></i><i class="w-3 h-3 rounded-full bg-amber-400"></i><i class="w-3 h-3 rounded-full bg-emerald-500"></i></span>
                        <div class="flex items-center flex-1 min-w-0 rounded-full bg-white border border-slate-400 px-3 focus-within:border-cyan-600">
                            <span class="text-sm shrink-0" data-ui="lock" aria-hidden="true"></span>
                            <input data-ui="address" type="text" aria-label="Web address" autocomplete="off" autocapitalize="off" spellcheck="false" class="flex-1 min-w-0 bg-transparent py-1.5 px-2 text-sm font-mono text-slate-900 outline-none" />
                        </div>
                        <button type="submit" class="px-3 py-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold">Go</button>
                    </form>
                    <div class="h-1 bg-slate-200"><div class="h-full bg-cyan-500" data-ui="progress" style="width:0"></div></div>
                    <div class="h-64 overflow-y-auto text-slate-900 relative" data-ui="page" tabindex="0" role="region" aria-label="Web page"></div>
                </div>

                <div>
                    <div class="text-sm font-semibold text-slate-200 mb-2">The same address, split into parts. Click one to see what it does.</div>
                    <div class="flex flex-wrap gap-1.5" data-ui="parts"></div>
                    <div class="mt-3 p-4 rounded-xl bg-slate-950 border border-slate-800 min-h-[6.5rem]" data-ui="info" aria-live="polite"></div>
                </div>

                <div>
                    <div class="text-sm font-semibold text-slate-200 mb-2">Try changing it, or type in the address bar and press Enter.</div>
                    <div class="flex flex-wrap gap-2" data-ui="experiments">
                        ${EXPERIMENTS.map((e, i) => `<button type="button" data-try="${i}" class="px-3 py-2 rounded-lg text-sm bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200">${e.label}</button>`).join('')}
                        <button type="button" data-reset class="px-3 py-2 rounded-lg text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold">Start over</button>
                    </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div class="p-4 rounded-xl bg-slate-950 border border-slate-800">
                        <div class="text-xs font-semibold text-slate-400 mb-1">What is happening</div>
                        <p class="text-sm text-white leading-relaxed" data-ui="story" aria-live="polite"></p>
                    </div>
                    <div class="p-4 rounded-xl bg-slate-950 border border-slate-800">
                        <div class="text-xs font-semibold text-slate-400 mb-1">What the server received</div>
                        <pre class="text-sm font-mono text-emerald-300 whitespace-pre-wrap break-words" data-ui="sent"></pre>
                    </div>
                </div>
            </div>`;

        this.ui = {};
        this.host.querySelectorAll('[data-ui]').forEach(el => { this.ui[el.dataset.ui] = el; });
        this.ui.form.onsubmit = e => {
            e.preventDefault();
            this.open(this.ui.address.value);
        };
        this.host.querySelectorAll('[data-try]').forEach(btn => {
            btn.onclick = () => this.runExperiment(EXPERIMENTS[Number(btn.dataset.try)]);
        });
        this.host.querySelector('[data-reset]').onclick = () => this.open(START_URL);
        // Links inside the pretend page stay inside the pretend browser.
        this.ui.page.onclick = e => {
            const link = e.target.closest('[data-link]');
            if (!link) return;
            e.preventDefault();
            this.open(new URL(link.dataset.link, this.baseUrl()).href);
        };
    }

    /** The last address that was a real shop address, used to resolve links and experiments. */
    baseUrl() {
        return this.lastGood || START_URL;
    }

    runExperiment(experiment) {
        if (experiment.replace) {
            this.open(experiment.replace);
            return;
        }
        const url = new URL(this.baseUrl());
        experiment.apply(url);
        this.open(url.href);
    }

    parse(text) {
        const trimmed = text.trim();
        // Like a real browser, assume https when no scheme is given.
        const full = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        try {
            return new URL(full);
        } catch (e) {
            return null;
        }
    }

    async open(text, { quiet = false } = {}) {
        const visit = ++this.visit;
        const url = this.parse(text);
        if (!url || !url.hostname || url.hostname.includes('%')) {
            this.showProblem('That address does not make sense', 'The browser could not read it, so it did not try to go anywhere.', 'The browser could not split this into parts. Check for spaces or missing pieces.');
            return;
        }

        const previous = this.current;
        const onlyFragmentChanged = previous && previous.ok && url.href.split('#')[0] === previous.url.href.split('#')[0] && url.hash !== previous.url.hash;
        const showPort = /:443(?=[/?#]|$)/.test(text) && url.protocol === 'https:';
        this.ui.address.value = showPort ? url.href.replace(url.host, `${url.host}:443`) : url.href;
        this.ui.lock.textContent = url.protocol === 'https:' ? '🔒' : '⚠️';
        this.ui.lock.title = url.protocol === 'https:' ? 'Private connection' : 'Not private';
        this.renderParts(url, showPort);

        if (onlyFragmentChanged) {
            this.current = { url, ok: true };
            this.lastGood = this.ui.address.value;
            this.scrollToFragment(url);
            this.ui.sent.textContent = '(nothing was sent)';
            this.say(url.hash
                ? 'Only the # part changed, so the browser just scrolled. It did not contact the server.'
                : 'You removed the # part, so the browser went back to the top without contacting the server.');
            return;
        }

        if (!quiet) {
            this.say('Loading...');
            this.ui.progress.style.transition = 'width 0.6s ease-out';
            this.ui.progress.style.width = '85%';
            await wait(650);
            if (visit !== this.visit) return; // a newer address was opened meanwhile
        }
        this.ui.progress.style.transition = 'none';
        this.ui.progress.style.width = '0';
        this.load(url);
    }

    load(url) {
        this.current = { url, ok: false };
        const request = `GET ${url.pathname}${url.search}\nHost: ${url.hostname}`;
        const isHttp = url.protocol === 'http:';

        if (!isHttp && url.protocol !== 'https:') {
            this.showProblem('This browser cannot open that', `It does not know how to use ${url.protocol}//`, 'The first part tells the browser how to talk. A web browser speaks http and https.');
            return;
        }
        if (url.hostname === 'shop.example') {
            this.open(url.href.replace('shop.example', SHOP_HOST));
            return;
        }
        if (url.hostname !== SHOP_HOST) {
            this.showProblem('This site can\'t be found', `${url.hostname} is not in the phone book.`, 'DNS had no number for this name, so the browser had nowhere to go. No server was contacted.');
            return;
        }
        // Standard ports are hidden by URL, so any port left over is a non-standard one.
        if (url.port) {
            this.showProblem('This site refused to connect', `Nothing answered at door ${url.port}.`, 'The browser found the right server but knocked on a door nobody was listening at.');
            return;
        }
        if (isHttp) {
            const secure = new URL(url.href.replace(/^http:/, 'https:'));
            this.current = { url: secure, ok: true };
            this.lastGood = secure.href;
            this.ui.address.value = secure.href;
            this.ui.lock.textContent = '🔒';
            this.renderParts(secure, false);
            this.renderShop(secure);
            this.ui.sent.textContent = `${request}\n\nServer replied: use https instead\n\n${request}`;
            this.say('http is not private, so the shop told the browser to come back using https. Look at the address now.');
            return;
        }

        this.lastGood = this.ui.address.value;
        this.ui.sent.textContent = request;
        this.current.ok = true;
        if (url.pathname === '/') {
            this.renderHome();
            this.say('A path of just / means the front page.');
        } else if (PRODUCTS[url.pathname]) {
            this.renderShop(url);
            this.say(this.describeShop(url));
        } else {
            this.ui.page.innerHTML = this.problemHtml('404: Page not found', `The shop has no page called ${url.pathname}`);
            this.say('The browser reached the right server, but the path did not match any page. The server replied with error 404.');
        }
    }

    describeShop(url) {
        const notes = [`The server sent the ${PRODUCTS[url.pathname].title.toLowerCase()} page.`];
        if (url.searchParams.get('sort') === 'price') notes.push('sort=price put the cheapest first.');
        if (url.searchParams.get('color')) notes.push(`color=${url.searchParams.get('color')} hid everything else.`);
        const ignored = [...url.searchParams.keys()].filter(key => !['sort', 'color'].includes(key));
        if (ignored.length > 0) notes.push(`The shop does not use ${ignored.join(', ')}, so it ignored that.`);
        if (url.hash) notes.push(`The browser handled ${url.hash} by itself.`);
        return notes.join(' ');
    }

    // ---------- Pretend pages ----------
    navHtml() {
        return `<nav class="flex flex-wrap gap-4 px-4 py-2.5 bg-slate-800 text-white text-sm">
            <b>Example Shop</b>
            ${Object.entries(PRODUCTS).map(([path, p]) => `<a href="#" data-link="${path}" class="underline">${p.title}</a>`).join('')}
        </nav>`;
    }

    renderHome() {
        this.ui.page.innerHTML = `${this.navHtml()}<div class="p-5"><div class="text-xl font-bold">Welcome!</div><p class="text-sm text-slate-600 mt-1">Pick a section from the menu above.</p></div>`;
        this.ui.page.scrollTop = 0;
    }

    renderShop(url) {
        const section = PRODUCTS[url.pathname];
        if (!section) {
            this.renderHome();
            return;
        }
        const color = url.searchParams.get('color');
        let items = section.items.filter(item => !color || item[2] === color.toLowerCase());
        if (url.searchParams.get('sort') === 'price') items = [...items].sort((a, b) => a[1] - b[1]);

        this.ui.page.innerHTML = `
            ${this.navHtml()}
            <div class="p-4" data-section="products">
                <div class="text-xl font-bold" style="color:${section.color}">${section.title}</div>
                <div class="flex flex-wrap gap-3 text-sm mt-1">
                    <a href="#" data-link="?sort=price" class="underline text-blue-700">Sort by price</a>
                    <a href="#" data-link="?color=blue" class="underline text-blue-700">Blue only</a>
                    <a href="#" data-link="#reviews" class="underline text-blue-700">Reviews</a>
                </div>
                <div class="grid grid-cols-3 gap-2 mt-3 text-sm">
                    ${items.map(([name, price, shade]) => `
                        <div class="rounded-lg border border-slate-200 p-2">
                            <div class="h-14 rounded" style="background:${SWATCH[shade]}"></div>
                            <div class="font-semibold mt-1.5 leading-tight">${name}</div><div>$${price}</div>
                        </div>`).join('') || `<p class="col-span-3 text-slate-600">Nothing matches color=${escapeHtml(color)}.</p>`}
                </div>
            </div>
            <div class="p-4 bg-rose-50 min-h-[15.5rem]" data-section="reviews">
                <div class="text-lg font-bold text-rose-800">Reviews</div>
                <p class="text-sm mt-2">★★★★★ Exactly as pictured.</p>
                <p class="text-sm mt-1">★★★★ Arrived quickly.</p>
            </div>`;
        this.scrollToFragment(url);
    }

    scrollToFragment(url) {
        const name = url.hash.slice(1);
        const target = [...this.ui.page.querySelectorAll('[data-section]')].find(el => el.dataset.section === name);
        const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
        this.ui.page.scrollTo({ top: target ? target.offsetTop : 0, behavior });
    }

    problemHtml(title, detail) {
        return `<div class="h-full flex flex-col items-center justify-center text-center p-6">
            <div class="text-4xl" aria-hidden="true">🙁</div>
            <div class="text-lg font-bold mt-2">${escapeHtml(title)}</div>
            <p class="text-sm text-slate-600 mt-1 break-all">${escapeHtml(detail)}</p>
        </div>`;
    }

    showProblem(title, detail, story) {
        this.current = null;
        this.ui.progress.style.width = '0';
        this.ui.page.innerHTML = this.problemHtml(title, detail);
        this.ui.page.scrollTop = 0;
        this.ui.sent.textContent = '(nothing was sent)';
        this.say(story);
    }

    say(text) {
        this.ui.story.textContent = text;
    }

    // ---------- Parts ----------
    splitParts(url, showPort) {
        const labels = url.hostname.split('.');
        const hasSubdomain = labels.length > 2;
        return [
            ['scheme', `${url.protocol}//`],
            ['subdomain', hasSubdomain ? `${labels.slice(0, -2).join('.')}.` : ''],
            ['domain', labels.slice(-2).join('.')],
            ['port', url.port ? `:${url.port}` : showPort ? ':443' : ''],
            ['path', url.pathname],
            ['query', url.search],
            ['fragment', url.hash]
        ].filter(([, text]) => text);
    }

    renderParts(url, showPort) {
        const parts = this.splitParts(url, showPort);
        const before = this.shownParts;
        this.shownParts = Object.fromEntries(parts);
        this.ui.parts.innerHTML = parts.map(([key, text]) => `
            <button type="button" data-part="${key}" class="px-2.5 py-2 rounded-lg text-sm font-mono font-bold text-white break-all text-left ${PART_INFO[key].look}">${escapeHtml(text)}</button>`).join('');
        this.ui.parts.querySelectorAll('[data-part]').forEach(btn => {
            btn.onclick = () => this.selectPart(btn.dataset.part);
        });

        // Point at whatever just changed.
        const changed = before && parts.find(([key, text]) => before[key] !== text);
        const keep = this.selectedPart && this.shownParts[this.selectedPart] ? this.selectedPart : 'scheme';
        this.selectPart(changed ? changed[0] : keep);
    }

    selectPart(key) {
        this.selectedPart = key;
        const info = PART_INFO[key];
        this.ui.parts.querySelectorAll('[data-part]').forEach(btn => {
            const isOn = btn.dataset.part === key;
            btn.setAttribute('aria-pressed', String(isOn));
            btn.style.outline = isOn ? '3px solid #ffffff' : 'none';
            btn.style.outlineOffset = '1px';
        });
        this.ui.info.innerHTML = `
            <div class="text-base font-bold text-white">${info.name}: <span class="font-mono break-all">${escapeHtml(this.shownParts[key])}</span></div>
            <p class="text-sm text-slate-300 leading-relaxed mt-1">${info.what}</p>
            <p class="text-sm text-slate-400 mt-1">Used by: <span class="text-slate-200">${info.who}</span></p>`;
    }
}
