/**
 * Chapter 5 simulators: content policy, HSTS, file type and link privacy.
 * Everything is pretend; no script is ever run and nothing is sent.
 */
import { escapeHtml, wait, collectUi, simBox, panel, browserWindow, button, PRIMARY, DANGER, ChoiceRow, Switch } from './sim-kit.js?v=20261201c';

const verdictLook = kind => `p-4 rounded-xl border text-sm leading-relaxed ${{ safe: 'bg-emerald-950/50 border-emerald-600/50 text-emerald-100', bad: 'bg-rose-950/50 border-rose-600/50 text-rose-100' }[kind] || 'bg-slate-950 border-slate-800 text-slate-200'}`;

// =====================================================================
// 1. Content-Security-Policy
// =====================================================================

const POLICIES = {
    none: ['No policy', null],
    self: ['Only my own files', "script-src 'self'"],
    nonce: ['Only scripts with today\'s password', "script-src 'nonce-k3Xp9'"]
};

const SCRIPTS = [
    { id: 'own', label: 'The blog\'s own script', code: '<script src="/menu.js" nonce="k3Xp9">', allowed: () => true },
    { id: 'inline', label: 'Hidden code in a comment', code: '<script>takeOver()</script>', bad: true, allowed: policy => policy === 'none' },
    { id: 'external', label: 'Script from another site', code: '<script src="https://evil.example/spy.js">', bad: true, allowed: policy => policy === 'none' }
];

export class CspSim {
    constructor(host) {
        this.policy = 'none';
        this.comments = [];
        host.innerHTML = simBox(`
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">1. Choose the blog's policy</div>
                <div class="flex flex-wrap gap-2" data-ui="policies"></div>
                <code class="block mt-2 text-sm font-mono text-emerald-300 break-words" data-ui="header"></code>
            </div>
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">2. Be the attacker: post a comment</div>
                <div class="flex flex-wrap gap-2">${button('data-post="inline"', 'Comment with hidden code', DANGER)}${button('data-post="external"', 'Comment that loads a spy script', DANGER)}${button('data-reset', 'Start over')}</div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow('https://blog.example/post', 'h-72')}
                ${panel('Scripts on this page', '<div data-ui="scripts" class="space-y-2"></div>')}
            </div>
            <div data-ui="verdict" aria-live="polite"></div>`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.policies, Object.entries(POLICIES).map(([k, p]) => [k, p[0]]), 'none', value => {
            this.policy = value;
            this.render();
        });
        host.querySelectorAll('[data-post]').forEach(btn => {
            btn.onclick = () => {
                if (!this.comments.includes(btn.dataset.post)) this.comments.push(btn.dataset.post);
                this.render();
            };
        });
        host.querySelector('[data-reset]').onclick = () => {
            this.comments = [];
            this.render();
        };
        this.render();
    }

    render() {
        const rule = POLICIES[this.policy][1];
        this.ui.header.textContent = rule ? `Content-Security-Policy: ${rule}` : '(no Content-Security-Policy header)';
        const present = SCRIPTS.filter(s => s.id === 'own' || this.comments.includes(s.id));
        const ran = present.filter(s => s.bad && s.allowed(this.policy));
        const hijack = ran.some(s => s.id === 'inline');
        const spy = ran.some(s => s.id === 'external');

        this.ui.page.innerHTML = `
            <div class="${hijack ? 'bg-red-700' : 'bg-slate-800'} text-white px-4 py-2.5 font-bold">${hijack ? 'This blog has been taken over' : 'My Travel Blog'}</div>
            <div class="p-4 space-y-3 text-sm">
                <p class="text-base font-bold">A week in Lisbon</p>
                <p>The trams were wonderful.</p>
                ${spy ? '<div class="p-2 rounded bg-red-100 text-red-800">Spy script is recording what you type</div>' : ''}
                <p class="font-bold">Comments</p>
                ${this.comments.length ? this.comments.map(() => '<div class="p-2 rounded bg-slate-100">Nice post! <span class="text-slate-500">from stranger42</span></div>').join('') : '<p class="text-slate-500">No comments yet</p>'}
            </div>`;

        this.ui.scripts.innerHTML = present.map(s => {
            const isOk = s.allowed(this.policy);
            const look = !isOk ? 'border-emerald-600 bg-emerald-950/40' : s.bad ? 'border-rose-600 bg-rose-950/40' : 'border-slate-700 bg-slate-900';
            return `<div class="p-3 rounded-lg border text-sm ${look}">
                <div class="flex justify-between gap-2"><span class="text-white font-semibold">${s.label}</span><span class="${!isOk ? 'text-emerald-300' : s.bad ? 'text-rose-300' : 'text-slate-300'} font-bold">${isOk ? 'Ran' : 'Blocked'}</span></div>
                <code class="font-mono text-slate-400 break-all">${escapeHtml(s.code)}</code>
            </div>`;
        }).join('');

        const kind = this.comments.length === 0 ? '' : ran.length ? 'bad' : 'safe';
        this.ui.verdict.className = verdictLook(kind);
        this.ui.verdict.textContent = kind === '' ? 'Post a comment to see what the browser does with it.'
            : kind === 'bad' ? 'With no policy, the browser runs every script it finds. It cannot tell the attacker\'s script from the blog\'s own.'
            : this.policy === 'self' ? 'The policy allows scripts only from files on the blog itself. Code inside a comment and scripts from other sites are refused, while the blog\'s own script still works.'
            : 'Every page load gets a new random password, called a nonce. The blog\'s own script carries it. The attacker cannot guess it, so their scripts are refused.';
    }
}

// =====================================================================
// 2. Strict-Transport-Security
// =====================================================================

export class HstsSim {
    constructor(host) {
        this.knows = 'no';
        this.turn = 0;
        host.innerHTML = simBox(`
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">Has your browser been told to always use https for this bank?</div>
                <div class="flex flex-wrap gap-2" data-ui="knows"></div>
            </div>
            <div class="flex flex-wrap items-center gap-2">${button('data-go', 'Type bank.example and press Enter', PRIMARY)}</div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow('', 'h-56')}
                <div class="rounded-xl bg-black border-2 border-rose-900 p-4 min-h-[12rem] min-w-0">
                    <div class="text-sm font-semibold text-rose-300 mb-2">The attacker's screen (same airport Wi-Fi)</div>
                    <pre class="text-sm font-mono text-emerald-300 whitespace-pre-wrap break-words" data-ui="attacker"></pre>
                </div>
            </div>
            <div data-ui="verdict" aria-live="polite"></div>`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.knows, [['no', 'No'], ['visited', 'Yes, on an earlier visit'], ['preload', 'Yes, it is on the built-in list']], 'no', value => {
            this.knows = value;
            this.reset();
        });
        this.goButton = host.querySelector('[data-go]');
        this.goButton.onclick = () => this.go();
        this.reset();
    }

    reset() {
        this.turn++;
        this.ui.address.textContent = 'bank.example';
        this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center text-sm text-slate-500">Press the button above</div>';
        this.ui.attacker.textContent = 'Watching the Wi-Fi...';
        this.ui.verdict.className = verdictLook('');
        this.ui.verdict.textContent = 'You are at an airport. The attacker can read, and change, anything that is not scrambled.';
    }

    async go() {
        this.reset();
        const turn = this.turn;
        const isSafe = this.knows !== 'no';
        this.ui.address.textContent = isSafe ? 'https://bank.example' : 'http://bank.example';
        this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center text-sm text-slate-500">Loading...</div>';
        await wait(900);
        if (turn !== this.turn) return;
        if (isSafe) {
            this.ui.attacker.textContent = 'Captured:\n8fK2@x!9z#Lq...\n\nAll scrambled. I cannot read or change it.';
            this.ui.page.innerHTML = this.login();
            this.ui.verdict.className = verdictLook('safe');
            this.ui.verdict.textContent = this.knows === 'visited'
                ? 'On an earlier visit the bank sent Strict-Transport-Security. Your browser remembered, and switched to https by itself before sending anything.'
                : 'This bank is on a list built into the browser, so even your very first visit uses https.';
            this.wireLogin(() => {});
            return;
        }
        this.ui.attacker.textContent = 'Captured:\nGET / HTTP/1.1\nHost: bank.example\n\nNot scrambled. I will answer instead of the bank, and pass everything along.';
        this.ui.page.innerHTML = this.login();
        this.ui.verdict.className = verdictLook('bad');
        this.ui.verdict.textContent = 'Your browser tried http first. The attacker got in between, so the page looks right but the address says http. Sign in and watch the attacker\'s screen.';
        this.wireLogin(() => {
            this.ui.attacker.textContent = 'Captured:\nuser=sam\npassword=sunflower\n\nThank you.';
            this.ui.verdict.textContent = 'The password crossed the Wi-Fi unscrambled. This is called SSL stripping. Choose one of the Yes options and try again.';
        });
    }

    login() {
        return '<div class="bg-blue-900 text-white px-4 py-2.5 font-bold">Example Bank</div><div class="p-4 space-y-2 text-sm"><div>User: <b>sam</b></div><div>Password: <b>•••••••••</b></div><button type="button" data-signin class="px-4 py-2 rounded-lg bg-blue-800 text-white font-semibold">Sign in</button></div>';
    }

    wireLogin(after) {
        this.ui.page.querySelector('[data-signin]').onclick = () => {
            this.ui.page.innerHTML = '<div class="bg-blue-900 text-white px-4 py-2.5 font-bold">Example Bank</div><div class="p-4 text-sm">Welcome back, Sam.</div>';
            after();
        };
    }
}

// =====================================================================
// 3. X-Content-Type-Options
// =====================================================================

export class NosniffSim {
    constructor(host) {
        this.isOn = false;
        host.innerHTML = simBox(`
            <p class="text-sm text-slate-300">A forum lets people upload text files. An attacker uploads <code class="font-mono text-cyan-300">notes.txt</code>, which really contains code, and gets a page to load it as a script.</p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <div data-ui="toggle"></div>
                <div>${button('data-load', 'Load the page', PRIMARY)}</div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${panel('What the server sends with notes.txt', '<pre data-ui="headers" class="text-sm font-mono text-emerald-300 whitespace-pre-wrap"></pre>')}
                ${browserWindow('https://forum.example/thread', 'h-32')}
            </div>
            <div data-ui="verdict" aria-live="polite"></div>`);
        this.ui = collectUi(host);
        new Switch(this.ui.toggle, 'nosniff', false, isOn => {
            this.isOn = isOn;
            this.reset();
        });
        host.querySelector('[data-load]').onclick = () => this.load();
        this.reset();
    }

    reset() {
        this.ui.headers.textContent = `HTTP/1.1 200 OK\nContent-Type: text/plain${this.isOn ? '\nX-Content-Type-Options: nosniff' : ''}`;
        this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center text-sm text-slate-500">Page not loaded yet</div>';
        this.ui.verdict.className = verdictLook('');
        this.ui.verdict.textContent = 'The label says plain text. Will the browser believe it?';
    }

    load() {
        this.ui.page.innerHTML = this.isOn
            ? '<div class="bg-slate-800 text-white px-4 py-2.5 font-bold">Forum</div><div class="p-4 text-sm">Thread: Holiday ideas</div>'
            : '<div class="bg-red-700 text-white px-4 py-2.5 font-bold">Forum taken over</div><div class="p-4 text-sm">The code in notes.txt ran.</div>';
        this.ui.verdict.className = verdictLook(this.isOn ? 'safe' : 'bad');
        this.ui.verdict.textContent = this.isOn
            ? 'nosniff means "trust the label". The label says plain text, so the browser refused to run it as code.'
            : 'The browser ignored the label and ran the file as code. Turn on nosniff and load the page again.';
    }
}

// =====================================================================
// 4. Referrer-Policy
// =====================================================================

const SECRET_URL = 'https://clinic.example/results?patient=8841&key=z9q';
const REFERRER = {
    'strict-origin-when-cross-origin': ['Only the site name', 'https://clinic.example/', 'safe', 'Other sites learn which site you came from, but not the page or the key. This is what browsers do if no policy is set.'],
    'no-referrer': ['Nothing at all', '(none)', 'safe', 'The other site learns nothing about where you came from.'],
    'same-origin': ['Full address, but only within this site', '(none)', 'safe', 'Pages on the clinic\'s own site would see the full address. Other sites see nothing.'],
    'unsafe-url': ['The full address, always', SECRET_URL, 'bad', 'The whole address, including the patient number and key, is now in a stranger\'s log.']
};

export class ReferrerSim {
    constructor(host) {
        this.policy = 'strict-origin-when-cross-origin';
        host.innerHTML = simBox(`
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">What may the browser tell other sites?</div>
                <div class="flex flex-wrap gap-2" data-ui="policies"></div>
                <code class="block mt-2 text-sm font-mono text-emerald-300 break-words" data-ui="header"></code>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow(SECRET_URL, 'h-40')}
                ${panel('Visitor log at weather.example', '<pre data-ui="log" class="text-sm font-mono text-amber-300 whitespace-pre-wrap break-words"></pre>')}
            </div>
            <div data-ui="verdict" aria-live="polite"></div>`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.policies, Object.entries(REFERRER).map(([k, r]) => [k, r[0]]), this.policy, value => {
            this.policy = value;
            this.reset();
        });
        this.reset();
    }

    reset() {
        this.ui.header.textContent = `Referrer-Policy: ${this.policy}`;
        this.ui.address.textContent = SECRET_URL;
        this.ui.page.innerHTML = '<div class="bg-teal-800 text-white px-4 py-2.5 font-bold">Your test results</div><div class="p-4 text-sm space-y-2"><p>All clear!</p><p>Planning a walk? <button type="button" data-link class="underline text-blue-700">Check the weather</button></p></div>';
        this.ui.log.textContent = 'No visitors yet.';
        this.ui.verdict.className = verdictLook('');
        this.ui.verdict.textContent = 'This page\'s address contains private details. Click the link to another site.';
        this.ui.page.querySelector('[data-link]').onclick = () => this.follow();
    }

    follow() {
        const [, seen, kind, text] = REFERRER[this.policy];
        this.ui.address.textContent = 'https://weather.example/';
        this.ui.page.innerHTML = '<div class="bg-sky-600 text-white px-4 py-2.5 font-bold">Weather</div><div class="p-4 text-sm">Sunny, 21 degrees</div>';
        this.ui.log.textContent = `1 visitor\nCame from: ${seen}`;
        this.ui.verdict.className = verdictLook(kind);
        this.ui.verdict.textContent = `${text} Pick another option to try again.`;
    }
}
