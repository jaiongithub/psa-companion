/**
 * Coffee Order Simulator
 * A small working coffee app (front end) talking to a simulated server and database (back end).
 * Everything runs in the browser; no request ever leaves the page.
 */
import { escapeHtml } from '../../core/quiz-engine.js?v=20261201a';

const STARTING_STOCK = { macchiato: 5, coldbrew: 3, matcha: 1 };
const MENU = [
    { id: 'macchiato', name: 'Caramel Macchiato', price: 4.5, cup: '#d6a06a', drink: '#8a5a33' },
    { id: 'coldbrew', name: 'Cold Brew', price: 3.75, cup: '#cbd5e1', drink: '#3b2417' },
    { id: 'matcha', name: 'Matcha Latte', price: 5, cup: '#e7e5e4', drink: '#7ba05b' }
];
const MAX_QUANTITY = 5;
const TRACKER = ['Order received', 'Making your drinks', 'Ready to collect'];
const SERVER_STEPS = ['Read the order', 'Check the stock', 'Look up the prices', 'Save the order', 'Send a reply'];
const START_STORY = 'Pick a drink, add your name and place the order.';

const money = n => `$${n.toFixed(2)}`;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

const cupIcon = item => `
    <svg viewBox="0 0 40 44" class="w-9 h-10 shrink-0" aria-hidden="true">
        <path d="M 7 10 H 33 L 29 42 H 11 Z" fill="${item.cup}"/>
        <path d="M 9 18 H 31 L 28.5 38 H 11.5 Z" fill="${item.drink}"/>
        <rect x="4" y="5" width="32" height="6" rx="3" fill="#94a3b8"/>
    </svg>`;

export class CoffeeOrderSim {
    constructor(host) {
        this.host = host;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.cart = {};
        this.customer = '';
        this.connection = 'good';
        this.stock = { ...STARTING_STOCK };
        this.orders = [];
        this.nextOrderNumber = 1042;
        this.screen = { name: 'menu', error: '' };
        this.isBusy = false;
        this.mount();
        this.renderPhone();
        this.renderServer();
    }

    mount() {
        this.host.innerHTML = `
            <div class="rounded-2xl border border-slate-800 bg-[#0b1226] p-4 sm:p-6 space-y-5">
                <div class="flex flex-wrap items-center justify-between gap-3">
                    <p class="text-sm text-slate-300">Order a drink and watch where your order goes. Then try it with no internet, or order two matcha lattes.</p>
                    <div class="flex items-center gap-2 text-sm">
                        <label for="sim-connection" class="text-slate-400">Internet:</label>
                        <select id="sim-connection" class="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-100">
                            <option value="good">Good</option>
                            <option value="slow">Slow</option>
                            <option value="off">No connection</option>
                        </select>
                    </div>
                </div>

                <div class="grid grid-cols-1 lg:grid-cols-[270px_minmax(110px,1fr)_320px] gap-3 items-stretch">
                    <div>
                        <div class="text-sm font-bold text-cyan-300 mb-2 text-center">Your phone (front end)</div>
                        <div class="mx-auto w-full max-w-[290px] rounded-[2.2rem] bg-slate-800 border-2 border-slate-600 p-2.5 shadow-2xl">
                            <div class="rounded-[1.7rem] overflow-hidden bg-white text-slate-900 h-[490px] flex flex-col" data-ui="phone"></div>
                        </div>
                    </div>

                    <div class="relative min-h-[120px] lg:min-h-0 flex items-center justify-center" data-ui="lane">
                        <div class="absolute bg-slate-700 rounded-full left-1/2 top-0 bottom-0 w-1 -translate-x-1/2 lg:left-0 lg:right-0 lg:top-1/2 lg:bottom-auto lg:w-auto lg:h-1 lg:translate-x-0" data-ui="wire"></div>
                        <span class="relative px-2 py-1 bg-[#0b1226] text-xs text-slate-400 lg:mb-16" data-ui="laneLabel">Internet</span>
                        <div class="absolute opacity-0 pointer-events-none" data-ui="packet"></div>
                    </div>

                    <div class="flex flex-col">
                        <div class="text-sm font-bold text-emerald-300 mb-2 text-center">The shop's computer (back end)</div>
                        <div class="rounded-2xl bg-slate-900 border-2 border-slate-700 p-4 space-y-4 flex-1" data-ui="server"></div>
                    </div>
                </div>

                <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 min-h-[6rem] sm:min-h-[4.75rem]">
                    <div class="text-xs font-semibold text-slate-400 mb-1">What is happening</div>
                    <p class="text-sm text-white leading-relaxed" data-ui="story" aria-live="polite">${START_STORY}</p>
                </div>

                <details class="rounded-xl bg-slate-950 border border-slate-800">
                    <summary class="px-4 py-3 text-sm text-slate-300 cursor-pointer">See the actual messages that were sent</summary>
                    <pre class="px-4 pb-4 text-xs text-slate-300 font-mono whitespace-pre-wrap break-words" data-ui="wireLog">Nothing has been sent yet.</pre>
                </details>
            </div>`;

        this.ui = {};
        this.host.querySelectorAll('[data-ui]').forEach(el => { this.ui[el.dataset.ui] = el; });
        this.connectionSelect = this.host.querySelector('#sim-connection');
        this.connectionSelect.onchange = () => {
            this.connection = this.connectionSelect.value;
            this.ui.wire.style.opacity = this.connection === 'off' ? 0.25 : 1;
            this.ui.laneLabel.textContent = this.connection === 'off' ? 'No internet' : 'Internet';
            this.renderPhone();
        };
    }

    say(text) {
        this.ui.story.textContent = text;
    }

    /** The internet setting is fixed while a message is on its way. */
    setBusy(isBusy) {
        this.isBusy = isBusy;
        this.connectionSelect.disabled = isBusy;
        this.connectionSelect.style.opacity = isBusy ? 0.5 : 1;
    }

    cartTotal() {
        return MENU.reduce((sum, item) => sum + item.price * (this.cart[item.id] || 0), 0);
    }

    // ---------- Phone ----------
    renderPhone() {
        const signal = { good: '5G', slow: '3G', off: 'No service' }[this.connection];
        this.ui.phone.innerHTML = `
            <div class="px-5 pt-2.5 pb-1 flex justify-between text-[11px] font-semibold bg-amber-900 text-amber-50">
                <span>9:41</span><span>${signal}</span>
            </div>
            <div class="px-4 pb-3 pt-1 bg-amber-900 text-white text-lg font-bold">Bean There Coffee</div>
            ${this.screen.name === 'tracker' ? this.trackerScreen() : this.menuScreen()}`;

        if (this.screen.name === 'tracker') {
            this.ui.phone.querySelector('[data-again]').onclick = () => this.startOver();
            return;
        }
        this.ui.phone.querySelectorAll('[data-change]').forEach(btn => {
            btn.onclick = () => this.changeQuantity(btn.dataset.item, Number(btn.dataset.change));
        });
        const nameInput = this.ui.phone.querySelector('#sim-name');
        nameInput.value = this.customer;
        nameInput.oninput = () => { this.customer = nameInput.value; };
        this.ui.phone.querySelector('[data-place]').onclick = () => this.placeOrder();
    }

    menuScreen() {
        const locked = this.isBusy ? 'disabled' : '';
        return `
            <div class="flex-1 overflow-y-auto px-3 py-3 space-y-2">
                ${MENU.map(item => `
                    <div class="flex items-center gap-2 p-2 rounded-xl border border-slate-200">
                        ${cupIcon(item)}
                        <div class="flex-1 min-w-0">
                            <div class="text-[13px] font-semibold leading-tight">${item.name}</div>
                            <div class="text-xs text-slate-500">${money(item.price)}</div>
                        </div>
                        <div class="flex items-center gap-1">
                            <button type="button" ${locked} data-item="${item.id}" data-change="-1" aria-label="Remove one ${item.name}" class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 font-bold text-slate-700">−</button>
                            <span class="w-4 text-center text-sm font-bold">${this.cart[item.id] || 0}</span>
                            <button type="button" ${locked} data-item="${item.id}" data-change="1" aria-label="Add one ${item.name}" class="w-8 h-8 rounded-full bg-amber-100 hover:bg-amber-200 font-bold text-amber-900">+</button>
                        </div>
                    </div>`).join('')}
                <label for="sim-name" class="block text-xs text-slate-500 pt-1">Name for the cup</label>
                <input id="sim-name" type="text" maxlength="16" autocomplete="off" ${locked} placeholder="Your name" class="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm" />
                ${this.screen.error ? `<div class="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs" role="alert">${escapeHtml(this.screen.error)}</div>` : ''}
            </div>
            <div class="p-3 border-t border-slate-200 space-y-2">
                <div class="flex justify-between text-sm font-bold"><span>Total</span><span>${money(this.cartTotal())}</span></div>
                <button type="button" data-place ${locked} class="w-full py-3 rounded-xl font-bold text-sm text-white ${this.isBusy ? 'bg-slate-500' : 'bg-emerald-700 hover:bg-emerald-600'} flex items-center justify-center gap-2">
                    ${this.isBusy ? '<span class="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin"></span>Sending order...' : 'Place order'}
                </button>
            </div>`;
    }

    trackerScreen() {
        const { order, stage } = this.screen;
        return `
            <div class="flex-1 overflow-y-auto p-4 space-y-4">
                <div class="text-center">
                    <div class="mx-auto w-12 h-12 rounded-full bg-emerald-600 text-white text-2xl flex items-center justify-center">✓</div>
                    <div class="mt-2 font-bold">Thanks, ${escapeHtml(order.customer)}!</div>
                    <div class="text-sm text-slate-500">Order #${order.number}</div>
                </div>
                <div class="rounded-xl border border-slate-200 p-3 text-[13px] space-y-1">
                    ${order.lines.map(line => `<div class="flex justify-between gap-2"><span>${line.quantity} × ${line.name}</span><span>${money(line.price * line.quantity)}</span></div>`).join('')}
                    <div class="flex justify-between font-bold border-t border-slate-200 pt-1"><span>Total</span><span>${money(order.total)}</span></div>
                </div>
                <ol class="space-y-2.5">
                    ${TRACKER.map((label, i) => `
                        <li class="flex items-center gap-2.5 text-sm ${i <= stage ? 'font-semibold' : 'text-slate-500'}">
                            <span class="w-5 h-5 rounded-full shrink-0 flex items-center justify-center text-[11px] ${i <= stage ? 'bg-emerald-600 text-white' : 'border-2 border-slate-300'}">${i <= stage ? '✓' : ''}</span>${label}
                        </li>`).join('')}
                </ol>
            </div>
            <div class="p-3">
                <button type="button" data-again ${this.isBusy ? 'disabled' : ''} class="w-full py-3 rounded-xl font-bold text-sm ${this.isBusy ? 'bg-slate-200 text-slate-500' : 'bg-amber-900 hover:bg-amber-800 text-white'}">Order again</button>
            </div>`;
    }

    changeQuantity(id, change) {
        this.cart[id] = Math.min(MAX_QUANTITY, Math.max(0, (this.cart[id] || 0) + change));
        this.screen.error = '';
        this.renderPhone();
        this.ui.phone.querySelector(`[data-item="${id}"][data-change="${change}"]`).focus({ preventScroll: true });
        this.say('Your phone updated the total by itself. Nothing has been sent to the shop yet.');
    }

    startOver() {
        this.cart = {};
        this.screen = { name: 'menu', error: '' };
        this.renderPhone();
        this.renderServer();
        this.say(START_STORY);
    }

    // ---------- Server ----------
    renderServer({ step = -1, failedStep = -1, highlight = [], newOrder = null } = {}) {
        const stepRow = (label, i) => {
            const state = i === failedStep ? 'fail' : i < step ? 'done' : i === step ? 'now' : 'idle';
            const look = { fail: 'text-rose-300 font-semibold', done: 'text-emerald-300', now: 'text-white font-semibold', idle: 'text-slate-400' }[state];
            const mark = { fail: '✕', done: '✓', now: '●', idle: '○' }[state];
            return `<li class="flex items-center gap-2 text-sm ${look}"><span class="w-4 text-center">${mark}</span>${label}</li>`;
        };
        const orderRow = order => `
            <div class="flex justify-between gap-2 text-sm px-2 py-1 rounded ${order.number === newOrder ? 'bg-emerald-400/20 text-emerald-200' : 'text-slate-300'}">
                <span class="truncate">#${order.number} ${escapeHtml(order.customer)}</span><span>${money(order.total)}</span>
            </div>`;

        this.ui.server.innerHTML = `
            <ol class="space-y-1.5">${SERVER_STEPS.map(stepRow).join('')}</ol>
            <div>
                <div class="flex items-center justify-between mb-1.5">
                    <span class="text-xs font-semibold text-slate-400">Database: stock and prices</span>
                    <button type="button" data-restock ${this.isBusy ? 'disabled' : ''} class="text-xs px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 ${this.isBusy ? 'opacity-40' : ''}">Restock</button>
                </div>
                <table class="w-full text-sm">
                    <thead><tr class="text-left text-xs text-slate-400"><th class="font-medium py-1 px-2">Drink</th><th class="font-medium px-2">Price</th><th class="font-medium px-2 text-right">Left</th></tr></thead>
                    <tbody>${MENU.map(item => `
                        <tr class="${highlight.includes(item.id) ? 'bg-amber-400/20' : ''}">
                            <td class="py-1.5 px-2 text-slate-200">${item.name}</td><td class="px-2 text-slate-300">${money(item.price)}</td>
                            <td class="px-2 text-right font-bold ${this.stock[item.id] ? 'text-white' : 'text-rose-400'}">${this.stock[item.id]}</td>
                        </tr>`).join('')}</tbody>
                </table>
            </div>
            <div class="min-h-[7.5rem]">
                <div class="text-xs font-semibold text-slate-400 mb-1.5">Database: orders</div>
                ${this.orders.length === 0 ? '<div class="text-sm text-slate-400 px-2">No orders yet</div>' : this.orders.slice(-3).map(orderRow).join('')}
            </div>`;

        this.ui.server.querySelector('[data-restock]').onclick = () => {
            this.stock = { ...STARTING_STOCK };
            this.renderServer();
            this.say('The shop filled its shelves again. Only the database changed. Your phone was not told.');
        };
    }

    async serverStep(step, story, highlight = [], newOrder = null) {
        this.renderServer({ step, highlight, newOrder });
        this.say(story);
        await wait(1900);
    }

    // ---------- Messages crossing the internet ----------
    async travel(text, { toServer, ok = true, stopHalfway = false }) {
        const packet = this.ui.packet;
        const isSideways = window.matchMedia('(min-width: 1024px)').matches;
        const color = toServer ? 'bg-cyan-400 text-slate-950' : ok ? 'bg-emerald-400 text-slate-950' : 'bg-rose-600 text-white';
        packet.textContent = text;
        packet.className = `absolute z-10 px-3 py-2 rounded-lg text-xs font-bold shadow-xl whitespace-nowrap pointer-events-none opacity-0 ${color}`;

        const frame = fraction => isSideways
            ? { left: `${fraction * 100}%`, top: '50%', transform: 'translate(-50%, -50%)' }
            : { left: '50%', top: `${15 + fraction * 65}%`, transform: 'translate(-50%, -50%)' };
        const from = toServer ? 0 : 1;
        const to = stopHalfway ? 0.5 : 1 - from;
        const duration = this.reducedMotion ? 1 : this.connection === 'slow' ? 3600 : 1400;

        packet.animate(
            [{ ...frame(from), opacity: 1 }, { ...frame(to), opacity: 1 }],
            { duration, easing: 'ease-in-out', fill: 'forwards' }
        );
        // A timer, not the animation's own finish event, so the order never stalls in a hidden tab.
        await wait(duration);
        if (stopHalfway) {
            packet.classList.add('grayscale');
            await wait(1200);
        }
        packet.getAnimations().forEach(animation => animation.cancel());
    }

    // ---------- The order ----------
    async placeOrder() {
        if (this.isBusy) return;
        const wanted = MENU.filter(item => this.cart[item.id] > 0);
        const customer = this.customer.trim();

        // The front end catches simple mistakes before anything is sent.
        if (wanted.length === 0 || !customer) {
            this.screen.error = wanted.length === 0 ? 'Add at least one drink.' : 'Please enter a name for the cup.';
            this.renderPhone();
            this.say('Your phone noticed the problem by itself, so it sent nothing. This is the front end checking the form.');
            return;
        }

        this.setBusy(true);
        this.screen.error = '';
        this.renderPhone();
        this.renderServer();

        if (this.connection === 'off') {
            this.say('Your phone is trying to send the order, but there is no internet.');
            await this.travel('Order', { toServer: true, stopHalfway: true });
            this.finishWithError('No internet connection. Your order was not sent. Try again.');
            this.say('The order never reached the shop, so the database did not change. Your phone kept your cart so you can try again.');
            return;
        }

        const request = { customer, items: wanted.map(item => ({ id: item.id, quantity: this.cart[item.id] })) };
        this.ui.wireLog.textContent = `Phone to shop:\n\nPOST /orders HTTP/1.1\nContent-Type: application/json\n\n${JSON.stringify(request, null, 2)}`;
        this.say('Your phone packs the order into a message and sends it. Notice it sends what you want, not what it costs.');
        await this.travel('Order', { toServer: true });

        const ids = wanted.map(item => item.id);
        await this.serverStep(0, 'The order arrived. The shop\'s computer reads what you asked for.');
        await this.serverStep(1, 'It checks the database to see if there is enough left.', ids);

        const missing = wanted.find(item => this.stock[item.id] < this.cart[item.id]);
        if (missing) {
            await this.refuseOrder(missing);
            return;
        }

        await this.serverStep(2, 'It works out the total from its own price list. It never trusts a price sent by a phone, because the message could be changed.', ids);

        const order = {
            number: this.nextOrderNumber++,
            customer,
            lines: wanted.map(item => ({ name: item.name, price: item.price, quantity: this.cart[item.id] })),
            total: this.cartTotal()
        };
        ids.forEach(id => { this.stock[id] -= this.cart[id]; });
        this.orders.push(order);
        await this.serverStep(3, `It saves order #${order.number} and takes the drinks off the stock list.`, ids, order.number);
        await this.serverStep(4, 'It sends a reply to your phone.', [], order.number);

        this.logReply('201 Created', { order: order.number, total: order.total, status: TRACKER[0] });
        await this.travel('Confirmed', { toServer: false });
        this.renderServer({ step: SERVER_STEPS.length, newOrder: order.number });
        this.screen = { name: 'tracker', order, stage: 0 };
        this.renderPhone();
        this.say('Your phone got the reply and drew a new screen with your order number.');

        for (let stage = 1; stage < TRACKER.length; stage++) {
            await wait(2400);
            await this.travel(TRACKER[stage], { toServer: false });
            this.screen.stage = stage;
            this.renderPhone();
            this.say('The shop sent an update, and your phone changed the screen without reloading.');
        }
        this.setBusy(false);
        this.renderPhone();
        this.renderServer({ step: SERVER_STEPS.length, newOrder: order.number });
        this.say('Done! The front end showed you everything. The back end did the checking and remembering.');
    }

    async refuseOrder(missing) {
        const left = this.stock[missing.id];
        const message = left === 0 ? `Sorry, ${missing.name} is sold out.` : `Sorry, only ${left} ${missing.name} left.`;
        this.renderServer({ step: 1, failedStep: 1, highlight: [missing.id] });
        this.say('There is not enough left, so the shop refuses the order. Your phone could not know this: only the database does.');
        await wait(2600);
        this.logReply('409 Conflict', { error: message });
        await this.travel('Sorry', { toServer: false, ok: false });
        this.finishWithError(message);
        this.say('The reply came back, and your phone shows the message. Change the order, or press Restock and try again.');
    }

    logReply(status, body) {
        this.ui.wireLog.textContent += `\n\nShop to phone:\n\nHTTP/1.1 ${status}\nContent-Type: application/json\n\n${JSON.stringify(body, null, 2)}`;
    }

    finishWithError(message) {
        this.setBusy(false);
        this.screen = { name: 'menu', error: message };
        this.renderPhone();
        this.renderServer();
    }
}
