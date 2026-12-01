/**
 * Chapter 3 simulators: a simple website, a web app, request methods, message parts and status codes.
 * Everything runs in the page; no request is ever sent.
 */
import { escapeHtml, wait, collectUi, simBox, panel, storyBox, browserWindow, button, PRIMARY, ChoiceRow, NetworkPanel, PartExplorer } from './sim-kit.js?v=20261201c';

// =====================================================================
// 1. A simple website: every file is its own request
// =====================================================================

const BAKERY = 'bakery.example';
const BAKERY_PAGES = {
    '/index.html': { files: ['/style.css', '/bread.jpg'], title: 'Fresh bread every morning', text: 'Baked before sunrise, six days a week.', picture: '🍞' },
    '/about.html': { files: ['/style.css', '/baker.jpg'], title: 'Meet the baker', text: 'Rosa has been baking since 1998.', picture: '👩‍🍳' },
    '/menu.html': { files: ['/style.css'], title: 'Today\'s menu', text: 'Sourdough $6, Croissant $3, Rye $5', picture: '' }
};
const FILE_TYPES = { html: 'text/html', css: 'text/css', jpg: 'image/jpeg' };

export class BakerySim {
    constructor(host) {
        this.host = host;
        this.saved = new Set();
        this.visit = 0;
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2">
                ${button('data-go="/index.html"', 'Home')}${button('data-go="/about.html"', 'About')}${button('data-go="/menu.html"', 'Menu')}${button('data-go="/recipes.html"', 'A broken link')}${button('data-clear', 'Empty the cache')}
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow(`https://${BAKERY}/`, 'h-80')}
                ${panel('Messages sent', '<div data-ui="network"></div>')}
            </div>
            ${storyBox('Open a page and count the requests.')}`);
        this.ui = collectUi(host);
        this.network = new NetworkPanel(this.ui.network);
        host.querySelectorAll('[data-go]').forEach(btn => { btn.onclick = () => this.open(btn.dataset.go); });
        host.querySelector('[data-clear]').onclick = () => {
            this.saved.clear();
            this.say('The browser forgot its saved copies. Open a page again and it will ask for every file.');
        };
        this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center text-slate-500 text-sm">Pick a page above</div>';
    }

    say(text) { this.ui.story.textContent = text; }

    request(path, { status = '200', body, note } = {}) {
        const type = FILE_TYPES[path.split('.').pop()];
        this.network.add({
            method: 'GET', path, status, note,
            request: `GET ${path} HTTP/1.1\nHost: ${BAKERY}`,
            response: status === '404' ? 'HTTP/1.1 404 Not Found\nContent-Type: text/html\n\n<h1>Page not found</h1>'
                : note === 'saved copy' ? '(The browser used the copy it saved earlier. Nothing was sent.)'
                : `HTTP/1.1 200 OK\nContent-Type: ${type}\nCache-Control: max-age=3600\n\n${body}`
        });
    }

    async open(path) {
        const visit = ++this.visit;
        const page = BAKERY_PAGES[path];
        this.network.clear();
        this.ui.address.textContent = `https://${BAKERY}${path}`;
        this.ui.page.innerHTML = '<div class="p-5 text-slate-500 text-sm">Loading...</div>';
        await wait(500);
        if (visit !== this.visit) return;

        if (!page) {
            this.request(path, { status: '404' });
            this.ui.page.innerHTML = '<div class="h-full flex flex-col items-center justify-center"><div class="text-2xl font-bold">404</div><p class="text-sm text-slate-600 mt-1">We could not find that page.</p></div>';
            this.say('The server looked for a file with that name and did not find one, so it answered 404.');
            return;
        }

        this.request(path, { body: `<link href="/style.css">\n<h1>${page.title}</h1>\n<p>${page.text}</p>${page.files[1] ? `\n<img src="${page.files[1]}">` : ''}` });
        this.draw(page, {});
        this.say('The HTML arrived. It is only text, and it mentions other files the browser needs.');

        const done = {};
        for (const file of page.files) {
            await wait(1300);
            if (visit !== this.visit) return;
            const isSaved = this.saved.has(file);
            this.request(file, isSaved ? { note: 'saved copy' } : { body: file.endsWith('.css') ? 'h1 { color: brown; }' : '(picture data)' });
            this.saved.add(file);
            done[file.endsWith('.css') ? 'css' : 'picture'] = true;
            this.draw(page, done);
            this.say(file.endsWith('.css') ? 'The style file arrived, so the page gets its colors.' : 'The picture arrived as a separate file.');
        }
        await wait(1000);
        if (visit !== this.visit) return;
        const asked = this.network.entries.filter(e => e.note !== 'saved copy').length;
        this.say(`Done. This one page needed ${this.network.entries.length} files. The browser sent ${asked} ${asked === 1 ? 'request' : 'requests'}${asked < this.network.entries.length ? ' and reused what it had saved' : ''}.`);
    }

    draw(page, done) {
        const styled = done.css;
        this.ui.page.innerHTML = `
            <div class="h-full ${styled ? 'bg-amber-50' : ''}">
                <div class="${styled ? 'bg-amber-800 text-white px-5 py-3 text-lg font-bold' : 'px-3 py-1'}">Sunrise Bakery</div>
                <div class="${styled ? 'p-5' : 'px-3'}">
                    <div class="${styled ? 'text-xl font-bold text-amber-900' : 'font-bold'}">${page.title}</div>
                    <p class="${styled ? 'mt-1' : ''}">${page.text}</p>
                    ${page.picture ? `<div class="mt-3 w-28 h-24 flex items-center justify-center ${done.picture ? 'text-6xl' : 'border border-slate-400 text-xs text-slate-500'}">${done.picture ? page.picture : 'picture'}</div>` : ''}
                </div>
            </div>`;
    }
}

// =====================================================================
// 2. A web app: the server runs code, checks who you are and uses a database
// =====================================================================

const GADGETS = [{ id: 1, name: 'Laptop', price: 899 }, { id: 2, name: 'Monitor', price: 249 }, { id: 3, name: 'Keyboard', price: 59 }, { id: 4, name: 'Laptop Stand', price: 35 }];
const TASKS = [
    ['search', 'Search for "laptop"'],
    ['cartGuest', 'Add something to the cart without signing in'],
    ['login', 'Sign in'],
    ['cart', 'Add something to the cart again'],
    ['delete', 'Try to delete a product']
];

export class ShopAppSim {
    constructor(host) {
        this.host = host;
        this.user = null;
        this.cart = [];
        this.done = new Set();
        this.message = '';
        this.query = '';
        this.isBusy = false;
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-x-5 gap-y-1.5" data-ui="tasks"></div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="space-y-4 min-w-0">
                    ${browserWindow('https://gadgets.example', 'h-[25rem]')}
                    ${panel('The server\'s database', '<div data-ui="db" class="space-y-1 text-sm"></div>')}
                </div>
                ${panel('Messages sent', '<div data-ui="network"></div>')}
            </div>
            ${storyBox('Use the shop on the left and work through the list above.')}`);
        this.ui = collectUi(host);
        this.network = new NetworkPanel(this.ui.network);
        this.results = GADGETS;
        this.draw();
        this.drawTasks();
        this.drawDatabase();
    }

    say(text) { this.ui.story.textContent = text; }

    finishTask(id) {
        this.done.add(id);
        this.drawTasks();
    }

    drawTasks() {
        this.ui.tasks.innerHTML = TASKS.map(([id, label]) => `<span class="text-sm ${this.done.has(id) ? 'text-emerald-300' : 'text-slate-300'}">${this.done.has(id) ? '✓' : '○'} ${label}</span>`).join('');
    }

    drawDatabase(isNew = '') {
        const row = (key, text) => `<div class="px-2 py-1 rounded ${isNew === key ? 'bg-emerald-400/20 text-emerald-200' : 'text-slate-300'}">${text}</div>`;
        this.ui.db.innerHTML = row('session', this.user ? 'Signed-in visitors: session s7k2 belongs to sam (customer)' : 'Signed-in visitors: none')
            + row('cart', this.cart.length ? `Sam's cart: ${this.cart.map(escapeHtml).join(', ')}` : 'Carts: empty');
    }

    draw() {
        this.ui.page.innerHTML = `
            <div class="bg-indigo-700 text-white px-4 py-2.5 flex items-center justify-between gap-2">
                <b>Gadgets</b><span class="text-sm">${this.user ? `Hi Sam · Cart (${this.cart.length})` : 'Not signed in'}</span>
            </div>
            <div class="p-3 space-y-3">
                <form data-search class="flex gap-2">
                    <input aria-label="Search products" value="${escapeHtml(this.query)}" autocomplete="off" placeholder="Search products" class="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm" />
                    <button class="px-3 rounded-lg bg-indigo-700 text-white text-sm font-semibold">Search</button>
                </form>
                ${this.message ? `<div class="p-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-sm" role="alert">${this.message}</div>` : ''}
                <div class="space-y-1.5">
                    ${this.results.map(g => `
                        <div class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-slate-200 text-sm">
                            <span class="flex-1 min-w-0"><b>${g.name}</b> $${g.price}</span>
                            <button data-add="${g.id}" class="px-2.5 py-1.5 rounded bg-emerald-700 text-white font-semibold">Add</button>
                            <button data-del="${g.id}" aria-label="Delete ${g.name}" class="px-2.5 py-1.5 rounded bg-slate-200 text-slate-800">Delete</button>
                        </div>`).join('') || '<p class="text-sm text-slate-600">No products found.</p>'}
                </div>
                ${this.user ? '' : `
                    <form data-login class="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200">
                        <span class="text-sm">Sign in as <b>sam</b>, password already filled in</span>
                        <button class="px-3 py-1.5 rounded-lg bg-indigo-700 text-white text-sm font-semibold">Sign in</button>
                    </form>`}
            </div>`;
        const page = this.ui.page;
        page.querySelector('[data-search]').onsubmit = e => {
            e.preventDefault();
            this.search(page.querySelector('[data-search] input').value);
        };
        page.querySelectorAll('[data-add]').forEach(btn => { btn.onclick = () => this.add(Number(btn.dataset.add)); });
        page.querySelectorAll('[data-del]').forEach(btn => { btn.onclick = () => this.remove(Number(btn.dataset.del)); });
        const login = page.querySelector('[data-login]');
        if (login) {
            login.onsubmit = e => {
                e.preventDefault();
                this.login();
            };
        }
    }

    /** Sends one pretend message, then applies the result. */
    async send({ method, path, body, status, reply, setCookie, then, story }) {
        if (this.isBusy) return;
        this.isBusy = true;
        this.say('Sending...');
        const cookie = this.user ? '\nCookie: session=s7k2' : '';
        await wait(600);
        this.network.add({
            method, path, status: status.slice(0, 3),
            request: `${method} ${path} HTTP/1.1\nHost: gadgets.example${cookie}${body ? `\nContent-Type: application/json\n\n${JSON.stringify(body)}` : ''}`,
            response: `HTTP/1.1 ${status}${setCookie ? `\nSet-Cookie: ${setCookie}` : ''}\nContent-Type: application/json\n\n${JSON.stringify(reply, null, 1)}`
        });
        this.isBusy = false;
        then();
        this.draw();
        this.say(story);
    }

    search(text) {
        const query = text.trim().slice(0, 40);
        const found = GADGETS.filter(g => g.name.toLowerCase().includes(query.toLowerCase()));
        this.send({
            method: 'GET', path: `/products?q=${encodeURIComponent(query.replace(/[\uD800-\uDFFF]/g, ''))}`, status: '200 OK', reply: found,
            then: () => {
                this.query = query;
                this.results = found;
                this.message = '';
                if (query.toLowerCase().includes('laptop')) this.finishTask('search');
            },
            story: 'The server searched its database and sent back only a list. The page updated itself without reloading.'
        });
    }

    login() {
        this.send({
            method: 'POST', path: '/login', body: { user: 'sam', password: '********' }, status: '200 OK', reply: { hello: 'Sam' }, setCookie: 'session=s7k2; HttpOnly; Secure',
            then: () => {
                this.user = 'sam';
                this.message = '';
                this.finishTask('login');
                this.drawDatabase('session');
            },
            story: 'The password was right, so the server remembered Sam and sent a cookie. Look for "Cookie:" in every request from now on.'
        });
    }

    add(id) {
        const gadget = GADGETS.find(g => g.id === id);
        if (!this.user) {
            this.send({
                method: 'POST', path: '/cart', body: { product: id }, status: '401 Unauthorized', reply: { error: 'Please sign in' },
                then: () => {
                    this.message = 'Please sign in first.';
                    this.finishTask('cartGuest');
                },
                story: '401 means "I do not know who you are". There was no cookie in the request.'
            });
            return;
        }
        this.send({
            method: 'POST', path: '/cart', body: { product: id }, status: '201 Created', reply: { added: gadget.name },
            then: () => {
                this.cart.push(gadget.name);
                this.message = '';
                this.finishTask('cart');
                this.drawDatabase('cart');
            },
            story: 'The cookie told the server this is Sam, so it saved the item in Sam\'s cart.'
        });
    }

    remove(id) {
        const isKnown = Boolean(this.user);
        this.send({
            method: 'DELETE', path: `/products/${id}`, status: isKnown ? '403 Forbidden' : '401 Unauthorized', reply: { error: isKnown ? 'Only staff can delete products' : 'Please sign in' },
            then: () => {
                this.message = isKnown ? 'Only staff can delete products.' : 'Please sign in first.';
                if (isKnown) this.finishTask('delete');
            },
            story: isKnown ? '403 means "I know who you are, and you are not allowed". Sam is a customer, not staff.' : '401 again: the server does not know who is asking. Sign in and try once more.'
        });
    }
}

// =====================================================================
// 3. Methods: what happens when the same request is sent twice
// =====================================================================

const METHODS = {
    GET: { label: 'GET: read a note', path: '/notes/1', what: 'reads' },
    POST: { label: 'POST: add a note', path: '/notes', body: { text: 'Buy milk' } },
    PUT: { label: 'PUT: replace note 1', path: '/notes/1', body: { text: 'Call Mum at 6' } },
    DELETE: { label: 'DELETE: remove note 1', path: '/notes/1' }
};

export class MethodsSim {
    constructor(host) {
        this.host = host;
        this.method = 'GET';
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2" data-ui="methods"></div>
            <div class="flex flex-wrap gap-2">${button('data-send', 'Send request', PRIMARY)}${button('data-reset', 'Start over')}</div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${panel('Notes saved on the server', '<div data-ui="board" class="grid grid-cols-2 gap-2 min-h-[11rem] content-start"></div>')}
                ${panel('Messages sent', '<div data-ui="network"></div>')}
            </div>
            ${storyBox('Choose a method and send it. Then send the same one again and compare.')}`);
        this.ui = collectUi(host);
        this.network = new NetworkPanel(this.ui.network);
        this.choice = new ChoiceRow(this.ui.methods, Object.entries(METHODS).map(([k, m]) => [k, m.label]), 'GET', value => { this.method = value; });
        host.querySelector('[data-send]').onclick = () => this.send();
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    reset() {
        this.notes = [{ id: 1, text: 'Call Mum' }, { id: 2, text: 'Water plants' }];
        this.nextId = 3;
        this.lastMethod = null;
        this.network.clear();
        this.draw();
        this.ui.story.textContent = 'Choose a method and send it. Then send the same one again and compare.';
    }

    draw(changed = null) {
        this.ui.board.innerHTML = this.notes.map(n => `
            <div class="p-3 rounded-lg text-sm text-slate-900 ${n.id === changed ? 'bg-emerald-200' : 'bg-amber-200'}"><div class="text-xs text-slate-600">Note ${n.id}</div>${n.text}</div>`).join('') || '<div class="text-sm text-slate-400">No notes left</div>';
    }

    send() {
        const { path, body } = METHODS[this.method];
        const isRepeat = this.lastMethod === this.method;
        const first = this.notes.find(n => n.id === 1);
        let status = '200 OK';
        let reply = first;
        let changed = null;
        let story = '';

        if (this.method === 'GET') {
            if (!first) [status, reply] = ['404 Not Found', { error: 'No such note' }];
            story = first ? 'GET only reads. Send it a hundred times and nothing on the server changes.' : 'Note 1 is gone, so there is nothing to read.';
        } else if (this.method === 'POST') {
            const note = { id: this.nextId++, text: body.text };
            this.notes.push(note);
            [status, reply, changed] = ['201 Created', note, note.id];
            story = isRepeat ? 'A second "Buy milk" appeared. Repeating a POST can repeat the effect, which is why shops warn you not to press Pay twice.' : 'POST created something new. Now send it again.';
        } else if (this.method === 'PUT') {
            if (first) first.text = body.text;
            else this.notes.unshift({ id: 1, text: body.text });
            [status, reply, changed] = [first ? '200 OK' : '201 Created', { id: 1, text: body.text }, 1];
            story = isRepeat ? 'Same result as before. Repeating a PUT is harmless because it sets the note to the same thing.' : 'PUT replaced the whole note. Now send it again.';
        } else {
            if (!first) [status, reply] = ['404 Not Found', { error: 'No such note' }];
            else [status, reply] = ['204 No Content', null];
            this.notes = this.notes.filter(n => n.id !== 1);
            story = first ? 'DELETE removed note 1. Now send it again.' : 'It was already gone. The answer is different (404), but the notes did not change.';
        }

        this.lastMethod = this.method;
        this.network.add({
            method: this.method, path, status: status.slice(0, 3),
            request: `${this.method} ${path} HTTP/1.1\nHost: notes.example${body ? `\nContent-Type: application/json\n\n${JSON.stringify(body)}` : ''}`,
            response: `HTTP/1.1 ${status}${reply ? `\nContent-Type: application/json\n\n${JSON.stringify(reply)}` : ''}`
        });
        this.draw(changed);
        this.ui.story.textContent = story;
    }
}

// =====================================================================
// 4. The parts of a message, and ways to write the body
// =====================================================================

const C = { line: '#c4b5fd', header: '#67e8f9', blank: '#fda4af', body: '#6ee7b7' };
const BLANK = { text: '(empty line)', name: 'Empty line', what: 'Marks the end of the headers. Everything after it is the body. On the wire it is two invisible line breaks, written \\r\\n\\r\\n.', color: C.blank, newLine: true };

const BODIES = {
    form: ['Form', 'application/x-www-form-urlencoded', 'name=Sam&city=New+York', 'The classic way a web page form sends its fields. It looks like a URL query.'],
    json: ['JSON', 'application/json', '{"name":"Sam","city":"New York"}', 'The usual choice for apps. Easy for programs to read and write.'],
    multipart: ['File upload', 'multipart/form-data; boundary=XYZ', '--XYZ  name="name"  Sam  --XYZ  name="photo"; filename="me.jpg"  (picture data)  --XYZ--', 'Used when a form includes a file. A boundary line separates each piece.'],
    xml: ['XML', 'application/xml', '<person><name>Sam</name><city>New York</city></person>', 'An older format, still used by some business systems.']
};

export class MessageExplorer {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2" data-ui="which"></div>
            <div data-ui="parts"></div>
            <div data-ui="formats" class="space-y-2">
                <div class="text-sm font-semibold text-slate-200">The same details can be written in different formats:</div>
                <div class="flex flex-wrap gap-2" data-ui="bodies"></div>
            </div>`);
        this.ui = collectUi(host);
        this.which = 'request';
        this.body = 'json';
        this.explorer = new PartExplorer(this.ui.parts, this.parts());
        new ChoiceRow(this.ui.which, [['request', 'A request'], ['response', 'A response']], 'request', value => {
            this.which = value;
            this.ui.formats.style.display = value === 'request' ? '' : 'none';
            this.explorer.setParts(this.parts());
        });
        new ChoiceRow(this.ui.bodies, Object.entries(BODIES).map(([k, b]) => [k, b[0]]), 'json', value => {
            this.body = value;
            this.explorer.setParts(this.parts());
            this.explorer.selected = this.explorer.parts.length - 1;
            this.explorer.render();
        });
    }

    parts() {
        if (this.which === 'response') {
            return [
                { text: 'HTTP/1.1', name: 'Version', what: 'Which version of the HTTP rules this message uses.', color: C.line },
                { text: '201 Created', name: 'Status code', what: 'A number and short phrase saying how it went. You will see more of these below.', color: C.line },
                { text: 'Content-Type: application/json', name: 'Header: what kind of body this is', what: 'Tells the browser whether to show a page, draw a picture or read data.', color: C.header, newLine: true },
                { text: 'Set-Cookie: session=s7k2', name: 'Header: please remember this', what: 'Asks the browser to keep this value and send it back next time.', color: C.header, newLine: true },
                BLANK,
                { text: '{"id":42,"name":"Sam"}', name: 'Body', what: 'The thing you asked for: a page, a picture, or data.', color: C.body, newLine: true }
            ];
        }
        const [, type, body, what] = BODIES[this.body];
        return [
            { text: 'POST', name: 'Method', what: 'What you want to do. POST sends something new.', color: C.line },
            { text: '/people', name: 'Path', what: 'What you want to do it to. This is the path part of the URL from Chapter 2.', color: C.line },
            { text: 'HTTP/1.1', name: 'Version', what: 'Which version of the HTTP rules this message uses.', color: C.line },
            { text: 'Host: api.example', name: 'Header: which site', what: 'One server can run many sites, so the browser says which one it wants.', color: C.header, newLine: true },
            { text: `Content-Type: ${type}`, name: 'Header: how the body is written', what: 'Tells the server which format to expect.', color: C.header, newLine: true },
            BLANK,
            { text: body, name: 'Body', what: what, color: C.body, newLine: true }
        ];
    }
}

// =====================================================================
// 5. Status codes: what you would see
// =====================================================================

const CODES = {
    200: ['200 OK', '', 'Here is your page', 'Everything worked.', 'Nobody. All good.', '🙂'],
    201: ['201 Created', '', 'Account created', 'Something new was made, such as an account or an order.', 'Nobody. All good.', '🎉'],
    302: ['302 Found', '/login', 'Please sign in', 'The page is somewhere else. The browser goes there by itself.', 'Nobody. You were just sent elsewhere.', '➡️'],
    400: ['400 Bad Request', '', 'We did not understand that', 'The request was written wrongly, for example with a missing field.', 'Whoever sent the request', '❓'],
    401: ['401 Unauthorized', '', 'Who are you?', 'The server does not know who you are. Signing in usually fixes it.', 'Whoever sent the request', '🔑'],
    403: ['403 Forbidden', '', 'You are not allowed', 'The server understood you and said no.', 'Whoever sent the request', '⛔'],
    404: ['404 Not Found', '', 'Page not found', 'There is nothing at that address.', 'Whoever sent the request', '🔍'],
    429: ['429 Too Many Requests', '', 'Slow down', 'You sent too many requests in a short time.', 'Whoever sent the request', '🐢'],
    500: ['500 Internal Server Error', '', 'Something broke', 'The server\'s own code crashed.', 'The server', '💥'],
    503: ['503 Service Unavailable', '', 'Back soon', 'The server is too busy or down for repairs.', 'The server', '🛠️']
};

export class StatusCodeSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2" data-ui="codes"></div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow('https://site.example/profile', 'h-44')}
                ${panel('What it means', '<div data-ui="meaning" aria-live="polite"></div>')}
            </div>`);
        this.ui = collectUi(host);
        this.turn = 0;
        new ChoiceRow(this.ui.codes, Object.keys(CODES).map(code => [code, code]), '200', code => this.show(code));
        this.show('200');
    }

    async show(code) {
        const turn = ++this.turn;
        const [title, goTo, heading, meaning, whose, icon] = CODES[code];
        this.ui.address.textContent = 'https://site.example/profile';
        this.ui.meaning.innerHTML = `
            <div class="text-base font-bold text-white">${title}</div>
            <p class="text-sm text-slate-300 leading-relaxed mt-1">${meaning}</p>
            <p class="text-sm text-slate-400 mt-2">Whose problem is it? <span class="text-slate-200">${whose}</span></p>`;
        if (goTo) {
            this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center text-slate-500 text-sm">Going somewhere else...</div>';
            await wait(1100);
            if (turn !== this.turn) return;
            this.ui.address.textContent = `https://site.example${goTo}`;
        }
        this.ui.page.innerHTML = `<div class="h-full flex flex-col items-center justify-center text-center p-4"><div class="text-4xl" aria-hidden="true">${icon}</div><div class="text-lg font-bold mt-2">${heading}</div></div>`;
    }
}
