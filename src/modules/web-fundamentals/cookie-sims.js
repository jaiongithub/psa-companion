/**
 * Chapter 4 simulators: three attacks on a login cookie, and a cookie jar.
 * Everything is pretend and runs in the page; nothing is sent anywhere.
 */
import { collectUi, simBox, panel, storyBox, browserWindow, button, PRIMARY, ChoiceRow, Switch, PartExplorer } from './sim-kit.js?v=20261201c';

const COOKIE = 'session=s7k2';

const ATTACKS = {
    comment: 'A bad comment',
    wifi: 'Coffee shop Wi-Fi',
    trick: 'A trick website'
};

export class CookieAttackSim {
    constructor(host) {
        this.host = host;
        this.flags = { httpOnly: false, secure: false, sameSite: 'Lax' };
        this.attack = 'comment';
        this.balance = 500;
        host.innerHTML = simBox(`
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">1. Choose an attack</div>
                <div class="flex flex-wrap gap-2" data-ui="attacks"></div>
            </div>
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">2. Choose how the bank protects its cookie</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div data-ui="httpOnly"></div><div data-ui="secure"></div>
                    <div class="flex items-center justify-between gap-2 px-4 py-2 rounded-lg bg-slate-900 border border-slate-700 text-sm font-semibold text-slate-100">
                        <label for="sim-samesite">SameSite</label>
                        <select id="sim-samesite" class="px-2 py-1 rounded bg-slate-800 border border-slate-600 text-slate-100">
                            <option>Lax</option><option>Strict</option><option>None</option>
                        </select>
                    </div>
                </div>
                <code class="block mt-2 text-sm font-mono text-amber-300 break-words" data-ui="header"></code>
            </div>
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">3. Be the victim: use the page below</div>
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    ${browserWindow('', 'h-64')}
                    <div class="rounded-xl bg-black border-2 border-rose-900 p-4 min-h-[12rem] min-w-0">
                        <div class="text-sm font-semibold text-rose-300 mb-2">The attacker's screen</div>
                        <pre class="text-sm font-mono text-emerald-300 whitespace-pre-wrap break-words" data-ui="attacker"></pre>
                    </div>
                </div>
            </div>
            <div class="p-4 rounded-xl border text-sm leading-relaxed" data-ui="verdict" aria-live="polite"></div>`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.attacks, Object.entries(ATTACKS), 'comment', value => {
            this.attack = value;
            this.setUp();
        });
        new Switch(this.ui.httpOnly, 'HttpOnly', false, isOn => this.setFlag('httpOnly', isOn));
        new Switch(this.ui.secure, 'Secure', false, isOn => this.setFlag('secure', isOn));
        host.querySelector('#sim-samesite').onchange = e => this.setFlag('sameSite', e.target.value);
        this.setUp();
    }

    setFlag(name, value) {
        this.flags[name] = value;
        this.setUp();
    }

    /** Browsers refuse to store SameSite=None cookies that are not Secure. */
    isRejected() {
        return this.flags.sameSite === 'None' && !this.flags.secure;
    }

    setUp() {
        const { httpOnly, secure, sameSite } = this.flags;
        this.balance = 500;
        this.ui.header.textContent = `Set-Cookie: ${COOKIE}${httpOnly ? '; HttpOnly' : ''}${secure ? '; Secure' : ''}; SameSite=${sameSite}`;
        this.ui.attacker.textContent = 'Waiting...';
        if (this.isRejected()) {
            this.ui.address.textContent = 'https://bank.example';
            this.ui.page.innerHTML = this.bankPage('<p>You are signed out.</p>');
            this.verdict('', 'The browser threw this cookie away. SameSite=None is only allowed together with Secure, so you cannot stay signed in. Turn Secure on, or pick another SameSite value.');
            return;
        }
        this.verdict('', {
            comment: 'You are signed in to your bank, which has a message board. Someone left a comment with hidden code in it. Open it.',
            wifi: 'You are on shared Wi-Fi and the attacker can see anything that is not scrambled. An old bookmark uses http instead of https.',
            trick: 'You are signed in to your bank in another tab, and you land on this page.'
        }[this.attack]);
        this[`${this.attack}Page`]();
    }

    bankPage(content) {
        return `<div class="bg-blue-900 text-white px-4 py-2.5 font-bold">Example Bank</div><div class="p-4 space-y-3 text-sm">${content}</div>`;
    }

    pageButton(label, look = 'bg-blue-800 text-white') {
        return `<button type="button" data-act class="px-4 py-2 rounded-lg text-sm font-semibold ${look}">${label}</button>`;
    }

    onAct(handlers) {
        this.ui.page.querySelectorAll('[data-act]').forEach((btn, i) => { btn.onclick = handlers[i]; });
    }

    verdict(kind, text) {
        this.ui.verdict.className = `p-4 rounded-xl border text-sm leading-relaxed ${{ safe: 'bg-emerald-950/50 border-emerald-600/50 text-emerald-100', bad: 'bg-rose-950/50 border-rose-600/50 text-rose-100' }[kind] || 'bg-slate-950 border-slate-800 text-slate-200'}`;
        this.ui.verdict.textContent = text;
    }

    // ---------- Stealing the cookie with injected code ----------
    commentPage() {
        this.ui.address.textContent = 'https://bank.example/board';
        this.ui.page.innerHTML = this.bankPage(`<p><b>Message board</b></p><div class="p-3 rounded-lg bg-slate-100">Great service! <span class="text-slate-500">from stranger42</span></div>${this.pageButton('Open the comment')}`);
        this.onAct([() => {
            if (this.flags.httpOnly) {
                this.ui.attacker.textContent = 'Hidden code ran.\nCookies it could read: (none)';
                this.verdict('safe', 'Protected by HttpOnly. The code ran, but page code is not allowed to read this cookie. Note: the code can still act inside the page, so the bank must also stop bad comments. That is what labs on XSS are about.');
            } else {
                this.ui.attacker.textContent = `Hidden code ran.\nCookies it could read:\n${COOKIE}\n\nI can now sign in as you.`;
                this.verdict('bad', 'Stolen. Page code could read the cookie and send it away. With it, the attacker can pretend to be you. Turn on HttpOnly and try again.');
            }
        }]);
    }

    // ---------- Reading the cookie from unscrambled traffic ----------
    wifiPage() {
        this.ui.address.textContent = 'New tab';
        this.ui.page.innerHTML = `<div class="h-full flex flex-col items-center justify-center gap-3"><p class="text-sm text-slate-600">Bookmarks</p>${this.pageButton('http://bank.example')}</div>`;
        this.onAct([() => {
            const line = 'GET / HTTP/1.1\nHost: bank.example';
            this.ui.address.textContent = 'http://bank.example';
            if (this.flags.secure) {
                this.ui.attacker.textContent = `Captured:\n${line}\n\nNo cookie in it.`;
                this.ui.page.innerHTML = this.bankPage('<p>You are signed out.</p>');
                this.verdict('safe', 'Protected by Secure. The browser only sends this cookie over https, so it left the cookie out.');
            } else {
                this.ui.attacker.textContent = `Captured:\n${line}\nCookie: ${COOKIE}\n\nI can now sign in as you.`;
                this.ui.page.innerHTML = this.bankPage('<p>Welcome back, Sam.</p>');
                this.verdict('bad', 'Stolen. http is not scrambled, so anyone on the same Wi-Fi could read the cookie as it went past. Turn on Secure and try again.');
            }
        }]);
    }

    // ---------- Using the cookie from another site ----------
    trickPage() {
        this.ui.address.textContent = 'https://free-prizes.example';
        this.ui.page.innerHTML = `<div class="bg-fuchsia-700 text-white px-4 py-2.5 font-bold">You won a phone!</div>
            <div class="p-4 space-y-3 text-sm"><p>Bank balance in your other tab: <b data-balance>$${this.balance}</b></p>
            <div class="flex flex-wrap gap-2">${this.pageButton('Claim prize', 'bg-fuchsia-700 text-white')}${this.pageButton('Visit Example Bank', 'bg-slate-200 text-slate-900')}</div></div>`;
        this.onAct([() => this.claimPrize(), () => this.followLink()]);
    }

    claimPrize() {
        const isSent = this.flags.sameSite === 'None';
        const request = 'POST /transfer\nHost: bank.example';
        if (isSent) {
            this.balance = 0;
            this.ui.page.querySelector('[data-balance]').textContent = '$0';
            this.ui.attacker.textContent = `The hidden form sent:\n${request}\nCookie: ${COOKIE}\n\nBank replied: 200 OK\nI got $500.`;
            this.verdict('bad', 'The button sent a hidden form to your bank, and the browser added your cookie. The bank thought it was you. This is called CSRF. Choose Lax or Strict and try again.');
        } else {
            this.ui.attacker.textContent = `The hidden form sent:\n${request}\n(no cookie)\n\nBank replied: 401, please sign in`;
            this.verdict('safe', `Protected by SameSite=${this.flags.sameSite}. The form came from another site, so the browser left the cookie out and the bank refused.`);
        }
    }

    followLink() {
        const isSent = this.flags.sameSite !== 'Strict';
        this.ui.address.textContent = 'https://bank.example';
        this.ui.page.innerHTML = this.bankPage(isSent ? '<p>Welcome back, Sam.</p>' : '<p>You are signed out. Please sign in.</p>');
        this.ui.attacker.textContent = 'An ordinary link. Nothing to steal.';
        this.verdict('safe', this.flags.sameSite === 'None'
            ? 'You stay signed in, and an ordinary link is harmless. But None also adds your cookie to hidden forms. Go back and press Claim prize to see.'
            : isSent
            ? 'With Lax, following an ordinary link keeps you signed in, but hidden forms from other sites do not get your cookie.'
            : 'With Strict, the cookie is left out even for ordinary links from other sites. Very safe, but you look signed out at first.');
    }
}

// =====================================================================
// Cookie jar: which cookies get sent, and when they disappear
// =====================================================================

const DAY = 24 * 60;
const START_JAR = [
    { name: 'session', value: 's7k2', path: '/', life: null, note: 'no end date' },
    { name: 'remember', value: 'sam', path: '/', life: 30 * DAY, note: 'lasts 30 days' },
    { name: 'report', value: 'q3', path: '/reports', life: 60, note: 'lasts 1 hour' }
];
const VISITS = [['shop.example', '/'], ['shop.example', '/reports'], ['other.example', '/']];

export class CookieJarSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${panel('Cookie jar for shop.example', '<div data-ui="jar" class="space-y-2 min-h-[11rem]"></div>')}
                <div class="space-y-4">
                    ${panel('Visit a page', `<div class="flex flex-wrap gap-2">${VISITS.map(([site, path], i) => button(`data-visit="${i}"`, site + path)).join('')}</div>`)}
                    ${panel('Let time pass', `<div class="flex flex-wrap gap-2">${button('data-time="60"', 'Wait 1 hour')}${button('data-close', 'Close and reopen the browser')}${button(`data-time="${31 * DAY}"`, 'Wait 31 days')}${button('data-reset', 'Start over', PRIMARY)}</div>`)}
                    ${panel('What the browser sent', '<pre data-ui="sent" class="text-sm font-mono text-emerald-300 whitespace-pre-wrap break-words">Nothing yet.</pre>')}
                </div>
            </div>
            ${storyBox('Visit a page and see which cookies go along.')}`);
        this.ui = collectUi(host);
        host.querySelectorAll('[data-visit]').forEach(btn => { btn.onclick = () => this.visit(...VISITS[Number(btn.dataset.visit)]); });
        host.querySelectorAll('[data-time]').forEach(btn => { btn.onclick = () => this.pass(Number(btn.dataset.time)); });
        host.querySelector('[data-close]').onclick = () => this.closeBrowser();
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    say(text) { this.ui.story.textContent = text; }

    reset() {
        this.jar = START_JAR.map(c => ({ ...c }));
        this.draw();
        this.ui.sent.textContent = 'Nothing yet.';
        this.say('Visit a page and see which cookies go along.');
    }

    draw(sent = []) {
        this.ui.jar.innerHTML = this.jar.map(c => `
            <div class="p-3 rounded-lg border text-sm ${sent.includes(c.name) ? 'bg-amber-400/20 border-amber-400' : 'bg-slate-900 border-slate-800'}">
                <span class="font-mono text-amber-300 font-bold">${c.name}=${c.value}</span>
                <span class="text-slate-400 block">Path ${c.path}, ${c.note}</span>
            </div>`).join('') || '<div class="text-sm text-slate-400">The jar is empty.</div>';
    }

    visit(site, path) {
        const matching = site === 'shop.example' ? this.jar.filter(c => c.path === '/' || path.startsWith(c.path)) : [];
        this.draw(matching.map(c => c.name));
        this.ui.sent.textContent = `GET ${path} HTTP/1.1\nHost: ${site}${matching.length ? `\nCookie: ${matching.map(c => `${c.name}=${c.value}`).join('; ')}` : ''}`;
        this.say(site !== 'shop.example' ? 'A different site, so none of shop.example\'s cookies were sent.'
            : matching.length === 0 ? 'No cookies left to send, so the shop does not know you.'
            : path === '/reports' ? 'The browser added every cookie whose path matches /reports.'
            : `The browser added the cookies by itself.${this.jar.some(c => c.name === 'report') ? ' The report cookie stayed behind because its path is /reports.' : ''}`);
    }

    pass(minutes) {
        const before = this.jar.length;
        this.jar = this.jar.filter(c => c.life === null || c.life > minutes);
        this.jar.forEach(c => { if (c.life !== null) c.life -= minutes; });
        const gone = before - this.jar.length;
        this.draw();
        this.say(gone ? `${gone} ${gone === 1 ? 'cookie' : 'cookies'} ran out and ${gone === 1 ? 'was' : 'were'} removed.${this.jar.some(c => c.life === null) ? ' The session cookie has no end date, so it stays while the browser is open.' : ''}` : 'Nothing ran out.');
    }

    closeBrowser() {
        const had = this.jar.some(c => c.life === null);
        this.jar = this.jar.filter(c => c.life !== null);
        this.draw();
        this.say(had ? 'A cookie with no end date is called a session cookie. It normally goes when you close the browser. (Some browsers keep it if they restore your tabs.)' : 'Cookies with an end date are kept, even when the browser closes.');
    }
}

// =====================================================================
// Reading a Set-Cookie line
// =====================================================================

export class SetCookieExplorer {
    constructor(host) {
        host.innerHTML = simBox('<div data-ui="parts"></div>');
        new PartExplorer(collectUi(host).parts, [
            { text: 'Set-Cookie:', name: 'Set-Cookie', what: 'The server asks the browser to remember something.', color: '#94a3b8' },
            { text: `${COOKIE};`, name: 'Name and value', what: 'The cookie itself. For sign-in it should be long and random, so nobody can guess it. (Ours is short to fit.)', color: '#fcd34d' },
            { text: 'Domain=shop.example;', name: 'Domain', what: 'Which site gets it. Naming a domain also includes its subdomains, such as app.shop.example.', color: '#6ee7b7' },
            { text: 'Path=/;', name: 'Path', what: 'Only send it for addresses that start with this path. / means every page.', color: '#93c5fd' },
            { text: 'Max-Age=3600;', name: 'Max-Age', what: 'How many seconds to keep it. 3600 is one hour. Leave it out and it goes when the browser closes.', color: '#d8b4fe' },
            { text: 'Secure;', name: 'Secure', what: 'Only send it over https.', color: '#67e8f9' },
            { text: 'HttpOnly;', name: 'HttpOnly', what: 'Page code (JavaScript) may not read it.', color: '#fda4af' },
            { text: 'SameSite=Lax', name: 'SameSite', what: 'Whether to send it when the request comes from another site.', color: '#fdba74' }
        ]);
    }
}
