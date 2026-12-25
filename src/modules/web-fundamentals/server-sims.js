/**
 * Chapter 7 simulators: input checks, uploads, services behind the app, and settings and secrets.
 * Everything runs in the page; no request is ever sent and no file is ever read.
 */
import { escapeHtml, wait, collectUi, simBox, panel, storyBox, browserWindow, button, PRIMARY, ChoiceRow, Switch } from './sim-kit.js?v=20261201c';

const startOver = button('data-reset', 'Start over');

/** One row in a list of steps: waiting, passed, failed or skipped. */
const STEP_LOOK = {
    waiting: ['○', 'border-slate-800 text-slate-400'],
    busy: ['…', 'border-cyan-500 text-white bg-cyan-950/50'],
    passed: ['✓', 'border-emerald-600/60 text-emerald-100 bg-emerald-950/40'],
    failed: ['✗', 'border-rose-600/60 text-rose-100 bg-rose-950/40'],
    skipped: ['–', 'border-slate-800 text-slate-500']
};
const stepRow = (title, state, note = '') => {
    const [mark, look] = STEP_LOOK[state];
    return `<div class="px-3 py-2 rounded-lg border text-sm flex gap-2.5 ${look}"><span class="font-bold w-4 shrink-0 text-center" aria-hidden="true">${mark}</span><span class="min-w-0"><b>${title}</b>${note ? `<span class="block opacity-90">${note}</span>` : ''}</span></div>`;
};

// =====================================================================
// 1. Checking input
// =====================================================================

const PRICE = 899;
const MAX_ORDER = 10;
const DELIVERY = ['standard', 'express'];
const ORDERS = [
    ['good', 'A normal order', { quantity: 2, delivery: 'standard' }],
    ['many', '500 laptops', { quantity: 500, delivery: 'standard' }],
    ['minus', 'Minus 3 laptops', { quantity: -3, delivery: 'standard' }],
    ['word', '"lots" of laptops', { quantity: 'lots', delivery: 'standard' }],
    ['choice', 'A delivery we do not offer', { quantity: 2, delivery: 'free-gift' }]
];
const CHECKS = [
    { id: 'type', label: 'Type', rule: 'quantity is a whole number', isFine: o => Number.isInteger(o.quantity), error: 'quantity must be a whole number' },
    { id: 'range', label: 'Range', rule: `quantity is from 1 to ${MAX_ORDER}`, isFine: o => o.quantity >= 1 && o.quantity <= MAX_ORDER, error: `quantity must be from 1 to ${MAX_ORDER}` },
    { id: 'choice', label: 'Allowed values', rule: `delivery is ${DELIVERY.join(' or ')}`, isFine: o => DELIVERY.includes(o.delivery), error: 'unknown delivery' }
];
/** What goes wrong when an order is saved without the check that would have stopped it. */
const DAMAGE = {
    many: 'Saved. The shop has just promised 500 laptops it does not have. The page\'s own limit did not help, because the visitor changed it.',
    minus: 'Saved, and the total is below zero. The shop now owes the customer money.',
    word: 'Saved, but the total makes no sense. "lots" is not a number, so the sum failed. A real app might crash and answer 500.',
    choice: 'Saved with a delivery that does not exist. Nobody knows how to send it, and some later code may trip over it.'
};

export class InputCheckSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">1. Choose the order that arrives</div>
                <div class="flex flex-wrap gap-2" data-ui="orders"></div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                ${panel('The request', '<pre data-ui="request" class="text-sm font-mono text-slate-200 whitespace-pre-wrap break-words"></pre>')}
                <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 min-w-0 space-y-2">
                    <div class="text-sm font-semibold text-slate-200">2. Turn on the server's checks</div>
                    ${CHECKS.map(c => `<div data-ui="${c.id}"></div>`).join('')}
                    <div data-ui="steps" class="space-y-1.5 pt-1"></div>
                </div>
                ${panel('The reply and the database', '<pre data-ui="reply" class="text-sm font-mono whitespace-pre-wrap break-words min-h-[6rem]"></pre><div class="text-xs font-semibold text-slate-400 mt-3 mb-1">Saved orders</div><div data-ui="saved" class="text-sm font-mono min-h-[2.5rem]"></div>')}
            </div>
            <div class="flex flex-wrap gap-2">${button('data-send', '3. Send the order', PRIMARY)}${startOver}</div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelector('[data-send]').onclick = () => this.send();
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    reset() {
        this.isOn = { type: false, range: false, choice: false };
        CHECKS.forEach(c => new Switch(this.ui[c.id], c.label, false, isOn => {
            this.isOn[c.id] = isOn;
            this.clear(`${c.label} check ${isOn ? 'on' : 'off'}: ${c.rule}. Send the order and see.`);
        }));
        new ChoiceRow(this.ui.orders, ORDERS.map(([id, label]) => [id, escapeHtml(label)]), 'many', value => {
            this.pick(value);
            this.clear('Another order has arrived. Send it on to the app.');
        });
        this.pick('many');
        this.clear('This is the order that left the browser in Chapter 6. No checks are on. Send it and see what happens.');
    }

    pick(id) {
        this.orderId = id;
        this.order = ORDERS.find(([key]) => key === id)[2];
    }

    clear(story) {
        this.ui.request.textContent = `POST /orders HTTP/1.1\nHost: gadgets.example\n\n${JSON.stringify({ product: 1, ...this.order }, null, 1)}`;
        this.ui.reply.textContent = '(waiting)';
        this.ui.reply.style.color = '#94a3b8';
        this.ui.saved.innerHTML = '<span class="text-slate-500">(none)</span>';
        this.drawSteps(() => ['waiting']);
        this.ui.story.textContent = story;
    }

    drawSteps(stateOf) {
        this.ui.steps.innerHTML = CHECKS.filter(c => this.isOn[c.id]).map(c => stepRow(c.rule, ...stateOf(c))).join('') || '<div class="text-sm text-slate-400">No checks. Everything is accepted.</div>';
    }

    send() {
        const active = CHECKS.filter(c => this.isOn[c.id]);
        const failed = active.find(c => !c.isFine(this.order));
        this.drawSteps(c => (c === failed ? ['failed'] : failed && active.indexOf(c) > active.indexOf(failed) ? ['skipped'] : ['passed']));

        if (failed) {
            this.ui.reply.textContent = `HTTP/1.1 400 Bad Request\n\n${JSON.stringify({ error: failed.error }, null, 1)}`;
            this.ui.reply.style.color = '#fcd34d';
            this.ui.saved.innerHTML = '<span class="text-slate-500">(none)</span>';
            this.ui.story.textContent = `Stopped by the ${failed.label.toLowerCase()} check. The server answered 400 and saved nothing. The visitor cannot switch this check off.`;
            return;
        }
        const total = this.order.quantity * PRICE;
        const totalText = Number.isNaN(total) ? 'not a number' : `${total < 0 ? '-' : ''}$${Math.abs(total).toLocaleString('en-US')}`;
        const isGood = this.orderId === 'good';
        this.ui.reply.textContent = `HTTP/1.1 201 Created\n\n${JSON.stringify({ order: 1043, total: totalText }, null, 1)}`;
        this.ui.reply.style.color = isGood ? '#6ee7b7' : '#fda4af';
        this.ui.saved.innerHTML = `<div class="px-2 py-1 rounded ${isGood ? 'bg-emerald-400/20 text-emerald-100' : 'bg-rose-400/20 text-rose-100'}">#1043: ${escapeHtml(String(this.order.quantity))} × Laptop, ${escapeHtml(this.order.delivery)}, ${totalText}</div>`;
        this.ui.story.textContent = isGood
            ? `A normal order, and it went through.${active.length === CHECKS.length ? ' Good checks stay out of the way of honest customers.' : ''}`
            : `${DAMAGE[this.orderId]}${active.length ? ' The checks you turned on do not cover this.' : ''}`;
    }
}

// =====================================================================
// 2. Receiving an upload
// =====================================================================

const MAX_MB = 5;
const UPLOADS = [
    { id: 'cat', name: 'cat.jpg', icon: '🐱', size: 2, inside: 'a JPEG picture', isPicture: true },
    { id: 'big', name: 'holiday.jpg', icon: '🏖️', size: 48, inside: 'a JPEG picture', isPicture: true },
    { id: 'text', name: 'notes.txt', icon: '📄', size: 0.1, inside: 'plain text', isPicture: false },
    { id: 'fake', name: 'party.jpg', icon: '🎭', size: 0.1, inside: 'program code', isPicture: false }
];
const UPLOAD_STEPS = ['Is it small enough?', 'What is really inside?', 'Give it a new name', 'Store it where nothing can run'];

export class UploadSim {
    constructor(host) {
        this.host = host;
        this.run = 0;
        host.innerHTML = simBox(`
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">Choose a file to send as your profile picture:</div>
                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    ${UPLOADS.map(f => `<button type="button" data-file="${f.id}" class="p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-left flex items-center gap-3"><span class="text-3xl" aria-hidden="true">${f.icon}</span><span class="min-w-0"><b class="block text-sm text-white">${f.name}</b><span class="text-xs text-slate-400">${f.size < 1 ? '100 KB' : `${f.size} MB`}</span></span></button>`).join('')}
                </div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
                ${panel('What the sender says', '<div data-ui="claim" class="text-sm text-slate-200 leading-relaxed min-h-[7rem]"></div>')}
                ${panel('What the server does', '<div data-ui="steps" class="space-y-2"></div>')}
                ${panel('Stored files', '<div data-ui="stored" class="text-sm min-h-[7rem] space-y-2"></div>')}
            </div>
            <div class="flex flex-wrap gap-2">${startOver}</div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelectorAll('[data-file]').forEach(btn => { btn.onclick = () => this.send(UPLOADS.find(f => f.id === btn.dataset.file)); });
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    say(text) { this.ui.story.textContent = text; }

    reset() {
        this.run++;
        this.mark(null);
        this.ui.claim.innerHTML = '<span class="text-slate-500">No file yet</span>';
        this.ui.stored.innerHTML = '<span class="text-slate-500">(empty)</span>';
        this.drawSteps(-1);
        this.say('Send each file and watch how the server treats it. Two of them have the same ending but not the same contents.');
    }

    mark(id) {
        this.host.querySelectorAll('[data-file]').forEach(btn => {
            btn.setAttribute('aria-pressed', String(btn.dataset.file === id));
            btn.style.borderColor = btn.dataset.file === id ? '#22d3ee' : '';
        });
    }

    /** Steps before `current` have passed. */
    drawSteps(current, state = 'busy', note = '') {
        this.ui.steps.innerHTML = UPLOAD_STEPS.map((title, i) => {
            if (i < current) return stepRow(title, 'passed');
            if (i === current) return stepRow(title, state, note);
            return stepRow(title, state === 'failed' ? 'skipped' : 'waiting');
        }).join('');
    }

    async send(file) {
        const run = ++this.run;
        const isCurrent = async ms => {
            await wait(ms);
            return run === this.run;
        };
        this.mark(file.id);
        const claimedType = file.name.endsWith('.jpg') ? 'image/jpeg' : 'text/plain';
        this.ui.claim.innerHTML = `<div>Name: <b class="font-mono">${file.name}</b></div><div>Type: <b class="font-mono">${claimedType}</b></div><p class="mt-3 text-slate-400">Both were written by the sender, so they are claims, not facts.</p>`;
        this.ui.stored.innerHTML = '<span class="text-slate-500">(empty)</span>';

        this.drawSteps(0);
        this.say(`The limit is ${MAX_MB} MB. Without a limit, a few huge files could fill the disk.`);
        if (!await isCurrent(1500)) return;
        if (file.size > MAX_MB) {
            this.drawSteps(0, 'failed', `${file.size} MB, limit ${MAX_MB} MB`);
            this.say('Refused: 413 Content Too Large. The server can stop early and does not have to receive the rest of the file.');
            return;
        }

        this.drawSteps(1);
        this.say('Now the server ignores the name and reads the first few bytes. Many file types always begin the same way.');
        if (!await isCurrent(1800)) return;
        if (!file.isPicture) {
            this.drawSteps(1, 'failed', `It is ${file.inside}`);
            this.say(file.id === 'fake'
                ? 'Refused. The name says picture, but the contents are program code. A server that trusted the name would have kept it.'
                : 'Refused. This is honest text, but a profile picture has to be a picture.');
            return;
        }

        this.drawSteps(2, 'busy', `${file.name} becomes 8f3a61c0.jpg`);
        this.say('It really is a picture. The server gives it a new random name, so it cannot replace another visitor\'s file.');
        if (!await isCurrent(1800)) return;
        this.drawSteps(3);
        this.say('Last, it goes to a place that only stores files and hands them out.');
        if (!await isCurrent(1400)) return;
        this.drawSteps(UPLOAD_STEPS.length);
        this.ui.stored.innerHTML = `<div class="px-3 py-2 rounded-lg bg-emerald-400/15 text-emerald-100 flex items-center gap-3"><span class="text-3xl" aria-hidden="true">${file.icon}</span><b class="font-mono">8f3a61c0.jpg</b></div><p class="text-slate-400">Belongs to: Sam</p>`;
        this.say('Stored. The app remembers that this picture belongs to Sam. The old name is no longer needed.');
    }
}

// =====================================================================
// 3. Services behind the app
// =====================================================================

const SERVICES = [
    { id: 'stock', name: 'Stock', who: 'internal', ask: 'Is one laptop left?', answer: 'Yes, 1 kept for this order' },
    { id: 'payment', name: 'Payment', who: 'another company', ask: 'Please take $899', answer: 'Paid' },
    { id: 'email', name: 'Email', who: 'another company', ask: 'Please send a receipt', answer: 'Sent' }
];

export class ServicesSim {
    constructor(host) {
        this.host = host;
        this.run = 0;
        host.innerHTML = simBox(`
            <div>
                <div class="text-sm font-semibold text-slate-200 mb-2">Which services are working?</div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">${SERVICES.map(s => `<div data-ui="${s.id}"></div>`).join('')}</div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${browserWindow('https://gadgets.example/checkout', 'h-60')}
                ${panel('What the shop\'s server asks', '<div data-ui="calls" class="space-y-2"></div>')}
            </div>
            <div class="flex flex-wrap gap-2">${startOver}</div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    say(text) { this.ui.story.textContent = text; }

    reset() {
        this.isUp = { stock: true, payment: true, email: true };
        SERVICES.forEach(s => new Switch(this.ui[s.id], s.name, true, isOn => {
            this.isUp[s.id] = isOn;
            this.showCheckout();
            this.say(`The ${s.name.toLowerCase()} service is ${isOn ? 'working again' : 'down'}. Place the order and see what the customer sees.`);
        }));
        this.showCheckout();
        this.say('Everything is working. Place an order, then switch one service off and try again.');
    }

    page(content) {
        this.ui.page.innerHTML = `<div class="bg-indigo-700 text-white px-4 py-2.5 font-bold">Gadgets checkout</div><div class="p-5 space-y-3 text-sm">${content}</div>`;
    }

    showCheckout() {
        this.run++;
        this.drawCalls({});
        this.page('<div class="text-lg font-bold">💻 Laptop, $899</div><p>Deliver to: Sam, 5 Hill Road</p><button type="button" data-buy class="px-4 py-2 rounded-lg bg-emerald-700 text-white font-semibold">Place order</button>');
        this.ui.page.querySelector('[data-buy]').onclick = () => this.buy();
    }

    drawCalls(states) {
        this.ui.calls.innerHTML = SERVICES.map(s => stepRow(`${s.name} <span class="font-normal opacity-80">(${s.who})</span>`, ...(states[s.id] || ['waiting', s.ask]))).join('');
    }

    /** Shows the end of the checkout, with a way to go again. */
    finish(content, story) {
        this.page(`${content}<button type="button" data-again class="px-3 py-1.5 rounded-lg bg-slate-200 font-semibold">Back to checkout</button>`);
        this.ui.page.querySelector('[data-again]').onclick = () => {
            this.showCheckout();
            this.say('Ready for another order.');
        };
        this.say(story);
    }

    async buy() {
        const run = ++this.run;
        const states = {};
        this.page('<p class="text-base">Placing your order...</p>');
        this.say('One message left the browser. From here on, the shop\'s server is the one asking.');
        for (const service of SERVICES) {
            states[service.id] = ['busy', service.ask];
            this.drawCalls(states);
            await wait(1300);
            if (run !== this.run) return;
            if (this.isUp[service.id]) {
                states[service.id] = ['passed', service.answer];
                continue;
            }
            states[service.id] = ['failed', 'No answer. The server stopped waiting'];
            if (service.id === 'email') break;
            SERVICES.slice(SERVICES.indexOf(service) + 1).forEach(later => { states[later.id] = ['skipped', 'Not asked']; });
            if (service.id === 'payment') states.stock = ['passed', 'Laptop put back on the shelf'];
            this.drawCalls(states);
            this.finish(service.id === 'stock'
                ? '<div class="text-lg font-bold">We cannot take orders right now</div><p>Please try again in a few minutes. You have not been charged.</p>'
                : '<div class="text-lg font-bold">We could not take your payment</div><p>Your order was not placed. Please try again later.</p>',
            service.id === 'stock'
                ? 'The shop stopped before asking for money. Selling something that may not exist would be worse than waiting.'
                : 'Without a payment there is no order, so the shop also gave back the laptop it had kept. A half-finished order is a bug.');
            return;
        }
        this.drawCalls(states);
        this.finish(this.isUp.email
            ? '<div class="text-lg font-bold text-emerald-700">Thank you, Sam!</div><p>Order #1043 is confirmed. We have sent you a receipt.</p>'
            : '<div class="text-lg font-bold text-emerald-700">Thank you, Sam!</div><p>Order #1043 is confirmed. Your receipt will follow by email.</p>',
        this.isUp.email
            ? 'Three services helped, and the customer saw one page. The browser never contacted any of them.'
            : 'The order still went through. The receipt can wait, so the shop will try the email service again later.');
    }
}

// =====================================================================
// 4. Settings and secrets
// =====================================================================

const PLACES = [
    ['browser', 'The browser', 'visitors can read it'],
    ['code', 'The app\'s code', 'developers can read it'],
    ['settings', 'The server\'s settings', 'only the running app reads it']
];
const THINGS = [
    { name: 'The shop\'s logo', icon: '🖼️', place: 'browser', why: 'Visitors are supposed to see it.' },
    { name: 'The database password', icon: '🔑', place: 'settings', why: 'Only the running app needs it. In the code, everyone with a copy of the code would have it.' },
    { name: 'The rule "10% off above $100"', icon: '🏷️', place: 'code', why: 'The server must work out the price. A copy in the page may show it, but must not decide it.' },
    { name: 'The style file with the shop\'s colors', icon: '🎨', place: 'browser', why: 'The browser cannot draw the page without it, and it contains nothing private.' },
    { name: 'The secret key for the payment service', icon: '💳', place: 'settings', why: 'Whoever has this key can act as the shop. It must never be sent to a browser.' },
    { name: 'The check "is this person staff?"', icon: '🛂', place: 'code', why: 'It has to run on the server, where the visitor cannot skip it.' }
];

export class SecretsSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="p-4 rounded-xl bg-slate-950 border border-cyan-800 flex items-center gap-4 min-h-[5.5rem]">
                <div class="text-4xl" data-ui="icon" aria-hidden="true"></div>
                <div><div class="text-xs font-semibold text-slate-400" data-ui="count"></div><div class="text-base font-bold text-white" data-ui="name" aria-live="polite"></div></div>
            </div>
            <div class="text-sm font-semibold text-slate-200">Where does it belong? Choose a place.</div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                ${PLACES.map(([id, title, note]) => `<div class="min-w-0 space-y-2"><button type="button" data-place="${id}" class="w-full p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-600 text-left"><b class="block text-sm text-white">${title}</b><span class="text-xs text-slate-400">${note}</span></button><div data-ui="${id}" class="p-2 rounded-xl bg-slate-950 border border-slate-800 min-h-[6rem] space-y-1.5"></div></div>`).join('')}
            </div>
            ${storyBox()}
            <div class="flex flex-wrap gap-2">${startOver}</div>`);
        this.host = host;
        this.ui = collectUi(host);
        host.querySelectorAll('[data-place]').forEach(btn => { btn.onclick = () => this.put(btn.dataset.place); });
        host.querySelector('[data-reset]').onclick = () => this.reset();
        this.reset();
    }

    reset() {
        this.index = 0;
        PLACES.forEach(([id]) => { this.ui[id].innerHTML = ''; });
        this.ui.story.textContent = 'Six things, three places. Ask who needs to read each one.';
        this.drawThing();
    }

    drawThing() {
        const thing = THINGS[this.index];
        this.ui.icon.textContent = thing ? thing.icon : '✅';
        this.ui.count.textContent = thing ? `Item ${this.index + 1} of ${THINGS.length}` : 'Finished';
        this.ui.name.textContent = thing ? thing.name : 'Everything is in the right place.';
        this.host.querySelectorAll('[data-place]').forEach(btn => { btn.disabled = !thing; });
    }

    put(place) {
        const thing = THINGS[this.index];
        if (place !== thing.place) {
            this.ui.story.textContent = {
                browser: 'Not there. Everything in the browser can be read and changed by the visitor.',
                code: thing.place === 'settings' ? 'Not there. Code is copied to many computers, and old versions are kept.' : 'It could be kept there, but the browser is the one that needs it.',
                settings: 'Not there. Settings are for values that change from one server to another, and for secrets.'
            }[place];
            return;
        }
        this.ui[place].insertAdjacentHTML('beforeend', `<div class="px-2.5 py-1.5 rounded-lg bg-emerald-400/15 text-emerald-100 text-sm">${thing.icon} ${escapeHtml(thing.name)}</div>`);
        this.index++;
        this.ui.story.textContent = `Right. ${thing.why}`;
        this.drawThing();
    }
}
