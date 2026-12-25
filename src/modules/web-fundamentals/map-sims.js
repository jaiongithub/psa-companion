/**
 * Chapter 8 simulators: a clickable map of a web app, and seven weak points to place on it.
 * Everything runs in the page.
 */
import { collectUi, simBox, storyBox, button, PRIMARY } from './sim-kit.js?v=20261201c';

const ROOT = '../../../';
const PARTS = {
    browser: { icon: '💻', name: 'Browser', what: 'Draws the page and runs its scripts. Its user can change anything in it.', links: [['Chapter 6: Inside the Browser', 'learn-inside-the-browser.html']] },
    session: { icon: '🍪', name: 'Session cookie', what: 'Tells the server who is asking. Whoever holds it is treated as that person.', links: [['Chapter 4: Cookies', 'learn-cookies-sessions.html'], ['Authentication lessons', `${ROOT}learn-authentication.html`]] },
    request: { icon: '✉️', name: 'Request', what: 'Carries input to the server in its path, query, headers and body. All of it is chosen by the sender.', links: [['Chapter 3: HTTP', 'learn-http-protocol.html'], ['How your input travels', '../sql-injection/learn/input-travels.html']] },
    app: { icon: '⚙️', name: 'App code', what: 'Matches the request to a route, checks it, and decides what happens.', links: [['Chapter 7: Behind the Server', 'learn-behind-the-server.html']] },
    settings: { icon: '🔑', name: 'Settings and secrets', what: 'Passwords, keys and options the app needs. Visitors should never see them.', links: [['Section 7.5', 'learn-behind-the-server.html#settings']] },
    database: { icon: '🗄️', name: 'Database', what: 'Keeps the app\'s data and answers the queries the app writes.', links: [['Introduction to SQL', '../sql-injection/learn/intro-to-sql.html']] },
    files: { icon: '📁', name: 'Stored files', what: 'Pictures, documents and uploads kept on the server\'s disk.', links: [['Section 7.3', 'learn-behind-the-server.html#uploads'], ['Files, folders and paths', `${ROOT}learn.html`]] },
    services: { icon: '🔌', name: 'Other services', what: 'Programs the server contacts for help, such as payment and email.', links: [['Section 7.4', 'learn-behind-the-server.html#services']] }
};

/** Four columns, joined by arrows. On phones the columns stack. */
const COLUMNS = [['Your computer', ['browser', 'session']], ['On the way', ['request']], ['The server', ['app', 'settings']], ['Behind it', ['database', 'files', 'services']]];

const mapMarkup = `
    <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] gap-2 sm:gap-3 items-center">
        ${COLUMNS.map(([title, ids], i) => `${i ? '<div class="text-2xl text-slate-500 text-center rotate-90 sm:rotate-0" aria-hidden="true">⇄</div>' : ''}
            <div class="min-w-0 h-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col">
                <div class="text-xs font-semibold text-slate-400 mb-2 text-center">${title}</div>
                <div class="flex-1 flex flex-col justify-center gap-2">
                    ${ids.map(id => `<button type="button" data-part="${id}" class="relative w-full p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600 text-center"><span class="block text-2xl" aria-hidden="true">${PARTS[id].icon}</span><b class="block text-sm text-white">${PARTS[id].name}</b><span data-marks class="absolute top-1.5 right-2 text-base"></span></button>`).join('')}
                </div>
            </div>`).join('')}
    </div>`;

const linkList = links => links.map(([label, href]) => `<a href="${href}" class="inline-block px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600 text-sm text-cyan-300">${label} ›</a>`).join(' ');

// =====================================================================
// 1. The map
// =====================================================================

export class AppMapSim {
    constructor(host) {
        this.host = host;
        host.innerHTML = simBox(`${mapMarkup}<div data-ui="about" class="p-4 rounded-xl bg-slate-950 border border-slate-800 min-h-[8.5rem] sm:min-h-[7.5rem] space-y-2" aria-live="polite"></div>`);
        this.ui = collectUi(host);
        host.querySelectorAll('[data-part]').forEach(btn => { btn.onclick = () => this.show(btn.dataset.part); });
        this.show('browser');
    }

    show(id) {
        const part = PARTS[id];
        this.host.querySelectorAll('[data-part]').forEach(btn => {
            const isOn = btn.dataset.part === id;
            btn.setAttribute('aria-pressed', String(isOn));
            btn.style.borderColor = isOn ? '#22d3ee' : '';
            btn.style.background = isOn ? '#164e63' : '';
        });
        this.ui.about.innerHTML = `<div class="text-base font-bold text-white">${part.icon} ${part.name}</div><p class="text-sm text-slate-300 leading-relaxed">${part.what}</p><div class="flex flex-wrap gap-2">${linkList(part.links)}</div>`;
    }
}

// =====================================================================
// 2. Seven reports, seven weak points
// =====================================================================

const REPORTS = [
    { text: 'Session codes were handed out in order: 1001, 1002, 1003. A visitor worked out someone else\'s.', part: 'session', why: 'The app trusted that nobody could guess the next code. Session codes must be long and random.', next: ['Authentication', `${ROOT}learn-authentication.html`] },
    { text: 'A word typed in the search box changed the question that was put to the stored data.', part: 'database', why: 'The app mixed a visitor\'s text into its query. The two should be sent separately.', next: ['SQL Injection', `${ROOT}learn-sql-injection.html`] },
    { text: 'A comment contained code. It ran on the screen of everyone who read the comment.', part: 'browser', why: 'The page showed a visitor\'s text as if it were part of the page. It should be shown as plain words.' },
    { text: 'A request asked for a picture by name. The name led out of the pictures folder to a private document.', part: 'files', why: 'The app trusted a file name from the visitor. It should check where the name leads before opening anything.', next: ['Path Traversal', `${ROOT}learn.html`] },
    { text: 'Sam changed the number in an address and saw another customer\'s order.', part: 'app', why: 'The app knew who Sam was, but never asked whether the order was his to see. That check belongs in the app\'s code.' },
    { text: 'The shop can fetch a picture from any web address. Someone gave it an address inside the company\'s own network.', part: 'services', why: 'The app contacted an address chosen by a stranger. It should only contact services on its own list.' },
    { text: 'The shop was installed with the password "admin", and nobody ever changed it.', part: 'settings', why: 'The code may be perfect. The setup was not. Default passwords must be changed before an app goes live.' }
];

export class WeakPointsSim {
    constructor(host) {
        this.host = host;
        host.innerHTML = simBox(`
            <div class="p-4 rounded-xl bg-slate-950 border border-rose-900 min-h-[5rem]">
                <div class="text-xs font-semibold text-rose-300 mb-1" data-ui="count"></div>
                <div class="text-base font-semibold text-white leading-snug" data-ui="report" aria-live="polite"></div>
            </div>
            <div class="text-sm font-semibold text-slate-200">Which part was the weak point? Mark it on the map.</div>
            ${mapMarkup}
            ${storyBox()}
            <div class="flex flex-wrap items-center gap-2">${button('data-next', 'Next report', PRIMARY)}${button('data-reset', 'Start over')}<span data-ui="more"></span></div>`);
        this.ui = collectUi(host);
        this.nextButton = host.querySelector('[data-next]');
        host.querySelectorAll('[data-part]').forEach(btn => { btn.onclick = () => this.mark(btn); });
        this.nextButton.onclick = () => this.ask(this.index + 1);
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    reset() {
        this.host.querySelectorAll('[data-marks]').forEach(el => { el.textContent = ''; });
        this.ask(0);
    }

    color(id, look) {
        this.host.querySelectorAll('[data-part]').forEach(btn => {
            const isOn = btn.dataset.part === id;
            btn.style.borderColor = isOn ? look[0] : '';
            btn.style.background = isOn ? look[1] : '';
        });
    }

    ask(index) {
        this.index = index;
        this.isSolved = false;
        this.ui.count.textContent = `Report ${index + 1} of ${REPORTS.length}`;
        this.ui.report.textContent = REPORTS[index].text;
        this.ui.story.textContent = 'What did the app trust here, and which part should have been more careful?';
        this.ui.more.innerHTML = '';
        this.color(null, []);
        this.drawNext();
    }

    drawNext() {
        const canGoOn = this.isSolved && this.index < REPORTS.length - 1;
        this.nextButton.disabled = !canGoOn;
        this.nextButton.style.opacity = canGoOn ? 1 : 0.35;
    }

    mark(btn) {
        if (this.isSolved) return;
        const report = REPORTS[this.index];
        const id = btn.dataset.part;
        if (id !== report.part) {
            this.color(id, ['#f43f5e', '#4c0519']);
            this.ui.story.textContent = id === 'request'
                ? 'The request did carry it, but requests can carry anything. Which part should have been more careful with it?'
                : `Not ${PARTS[id].name.toLowerCase()}. Read the report again and look for the part it describes.`;
            return;
        }
        this.isSolved = true;
        this.color(id, ['#34d399', '#064e3b']);
        btn.querySelector('[data-marks]').textContent = '⚠️';
        const isLast = this.index === REPORTS.length - 1;
        this.ui.story.textContent = `Yes. ${report.why}${isLast ? ' All seven are marked. Every one of them began with something the app trusted.' : ''}`;
        this.ui.more.innerHTML = report.next ? linkList([[`Learn more: ${report.next[0]}`, report.next[1]]]) : '';
        this.drawNext();
    }
}
