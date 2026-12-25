/**
 * Scenes for Chapter 7: Behind the Server
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';

// =====================================================================
// 1. Choosing the right code
// =====================================================================

const ROUTE_ROWS = [
    { method: 'GET', path: '/', job: 'Show the home page', color: '#0e7490' },
    { method: 'GET', path: '/products/:id', job: 'Show one product', color: '#047857' },
    { method: 'POST', path: '/orders', job: 'Save an order', color: '#6d28d9' },
    { method: 'GET', path: '/orders', job: 'List my orders', color: '#b45309' }
];
const rowY = i => 96 + i * 72;
const ROUTE_TRIPS = [
    { key: 'r0', label: 'GET /products/4', row: 1, width: 156 },
    { key: 'r1', label: 'POST /orders', row: 2, width: 130 },
    { key: 'r2', label: 'GET /orders', row: 3, width: 122 }
];
const DOOR = [215, 204];

export const routesScene = {
    label: 'Animation: requests reach the web server one at a time. Each is compared with a list of routes, and the matching piece of code lights up. Requests to the same path with different methods reach different code.',
    width: 860,
    height: 430,
    steps: [
        { title: 'The app has a list of routes', text: 'Each line has a method, a path and the code to run. The part written :id can be any product number.', seconds: 5, follow: [[0, 430], [2.4, 430], [4, 650]] },
        { title: 'GET /products/4', text: 'The app compares the request with its list. The second line fits, with 4 as the id, so it runs the code that shows one product.', seconds: 7, follow: [[0, 210], [1, 210], [3, 430], [5, 650]] },
        { title: 'POST /orders', text: 'Someone sends an order. The method is POST and the path is /orders, so the code that saves an order runs.', seconds: 7, follow: [[0, 210], [1, 210], [3, 430], [5, 650]] },
        { title: 'GET /orders', text: 'The path is the same as before, but the method is different. It matches another line and runs different code.', seconds: 7, follow: [[0, 210], [1, 210], [3, 430], [5, 650]] },
        { title: 'Every line is a door', text: 'Four routes, four pieces of code. If one of them forgets its checks, the others cannot make up for it.', seconds: 5, follow: [[0, 430], [2.4, 650]] }
    ],
    art: `
        <rect width="860" height="430" fill="#0b1226"/>
        ${art.rack(30, 110, 110, 5, 'Web server')}
        <path d="M 145 204 H 300" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        <rect x="300" y="34" width="240" height="352" rx="12" fill="#0f172a" stroke="#475569" stroke-width="2"/>
        <text x="420" y="60" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">The app's routes</text>
        <text x="712" y="60" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">The code to run</text>
        ${ROUTE_ROWS.map((row, i) => `
            <path data-k="wire${i}" d="M 528 ${rowY(i) + 26} H 600" stroke="#334155" stroke-width="4"/>
            <rect data-k="row${i}" x="312" y="${rowY(i)}" width="216" height="52" rx="8" fill="#1e293b" stroke="#475569" stroke-width="2"/>
            <text x="324" y="${rowY(i) + 32}" font-size="15" font-weight="700" font-family="${MONO}" fill="#fcd34d">${row.method}</text>
            <text x="372" y="${rowY(i) + 32}" font-size="15" font-weight="600" font-family="${MONO}" fill="#f8fafc">${row.path}</text>
            <g data-k="code${i}">
                <rect x="600" y="${rowY(i)}" width="225" height="52" rx="8" fill="${row.color}"/>
                <text x="616" y="${rowY(i) + 32}" font-size="15" font-weight="700" fill="#ffffff">${row.job}</text>
            </g>`).join('')}
        ${ROUTE_TRIPS.map(trip => art.message(trip.key, trip.label, trip.width, '#0369a1')).join('')}`,

    update(c) {
        const isIntro = 1 - c.p(1, 0, 0.6);
        const isEnd = c.p(4, 0.2, 1);
        ROUTE_ROWS.forEach((row, i) => {
            const step = ROUTE_TRIPS.findIndex(trip => trip.row === i) + 1;
            const intro = c.p(0, 0.3 + i * 0.7, 0.8 + i * 0.7) * isIntro;
            const hit = step > 0 ? c.p(step, 4.2, 4.6) * (1 - c.p(step + 1, 0, 0.5)) : 0;
            const look = Math.max(intro, hit, isEnd);
            c.attr(`code${i}`, 'opacity', lerp(0.25, 1, look));
            c.attr(`wire${i}`, 'stroke', hit > 0.5 ? '#34d399' : '#334155');

            // The app reads down its list until a line fits.
            const isRead = ROUTE_TRIPS.some((trip, n) => {
                const t = c.linear(n + 1, 2.4, 4.2);
                return i <= trip.row && t > i / (trip.row + 1) && t <= (i + 1) / (trip.row + 1) && t < 1;
            });
            c.attr(`row${i}`, 'stroke', hit > 0.5 ? '#34d399' : isRead ? '#fbbf24' : '#475569');
            c.attr(`row${i}`, 'fill', hit > 0.5 ? '#064e3b' : isRead ? '#422006' : '#1e293b');
        });
        ROUTE_TRIPS.forEach((trip, n) => {
            const step = n + 1;
            c.place(trip.key, lerp(140, DOOR[0], c.p(step, 0.4, 2)), DOOR[1]);
            c.show(trip.key, c.p(step, 0.3, 0.8) * (1 - c.p(step, 6.4, 6.9)));
        });
    }
};

// =====================================================================
// 2. One order, several services
// =====================================================================

const SHOP_IN = [262, 215];
const SHOP = [420, 215];
const HELPERS = [
    { key: 'stock', name: 'Stock', note: 'same company', y: 80, color: '#047857', ask: 'One laptop?', answer: 'Kept for you' },
    { key: 'pay', name: 'Payment', note: 'another company', y: 215, color: '#6d28d9', ask: 'Take $899', answer: 'Paid' },
    { key: 'mail', name: 'Email', note: 'another company', y: 350, color: '#b45309', ask: 'Send receipt', answer: 'Sent' }
];
const HELPER_X = 725;

export const servicesScene = {
    label: 'Animation: a browser sends one order to a shop. The shop\'s server asks a stock service, a payment service and an email service in turn, and then sends one reply to the browser.',
    width: 860,
    height: 430,
    steps: [
        { title: 'The browser sends one order', text: 'One message goes to the shop. As far as the browser knows, the shop does everything itself.', seconds: 5, follow: [[0, 210], [1.4, 210], [3.4, 400]] },
        { title: 'The shop asks the stock service', text: 'It belongs to the same company, but it is a separate program. Now the server is the one asking.', seconds: 5.5, follow: [[0, 420], [0.6, 480], [2.2, 650], [3.4, 650], [5, 470]] },
        { title: 'It asks the payment service', text: 'This one belongs to another company. The shop sends a secret key with the request to prove who it is.', seconds: 5.5, follow: [[0, 470], [0.6, 480], [2.2, 650], [3.4, 650], [5, 470]] },
        { title: 'It asks the email service', text: 'A third helper sends the receipt. If it were busy, this job could wait.', seconds: 5.5, follow: [[0, 470], [0.6, 480], [2.2, 650], [3.4, 650], [5, 470]] },
        { title: 'The browser gets one answer', text: 'Four programs worked on it, but you see one page. The browser never talked to the helpers.', seconds: 5.5, follow: [[0, 420], [0.8, 400], [3, 210]] }
    ],
    art: `
        <rect width="860" height="430" fill="#0b1226"/>
        <path d="M 256 215 H 370" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${HELPERS.map(h => `<path data-k="${h.key}Wire" d="M 475 215 L ${HELPER_X - 80} ${h.y}" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>`).join('')}
        ${art.laptop(36, 130, 210, 150, `
            <rect width="194" height="32" fill="#4338ca"/><text x="12" y="21" font-size="15" font-weight="700" fill="#ffffff">Gadgets</text>
            <g data-k="order"><text x="12" y="60" font-size="15" font-weight="700" fill="#0f172a">Laptop, $899</text><rect data-k="buy" x="12" y="76" width="116" height="34" rx="8" fill="#047857"/><text x="70" y="98" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">Place order</text></g>
            <g data-k="waiting" opacity="0"><text x="97" y="88" text-anchor="middle" font-size="15" fill="#475569">One moment...</text></g>
            <g data-k="done" opacity="0"><text x="97" y="76" text-anchor="middle" font-size="17" font-weight="700" fill="#047857">Thank you, Sam!</text><text x="97" y="102" text-anchor="middle" font-size="14" fill="#334155">Order confirmed</text></g>`)}
        <text x="141" y="322" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>
        ${art.rack(370, 122, 100, 5, 'The shop')}
        ${HELPERS.map(h => `
            <g data-k="${h.key}Box"><rect x="${HELPER_X - 80}" y="${h.y - 40}" width="190" height="80" rx="10" fill="#1e293b" stroke="${h.color}" stroke-width="3"/>
                <text x="${HELPER_X - 62}" y="${h.y - 4}" font-size="17" font-weight="700" fill="#ffffff">${h.name}</text><text x="${HELPER_X - 62}" y="${h.y + 18}" font-size="14" fill="#cbd5e1">${h.note}</text></g>
            <g data-k="${h.key}Ok" opacity="0"><circle cx="${HELPER_X + 82}" cy="${h.y - 14}" r="15" fill="#059669"/><path d="M ${HELPER_X + 75} ${h.y - 14} l 5 6 l 10 -12" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></g>
            ${art.message(`${h.key}Ask`, h.ask, 116, '#0369a1')}
            ${art.message(`${h.key}Answer`, h.answer, 116, '#047857')}`).join('')}
        ${art.message('send', 'Order', 74, '#0369a1')}
        ${art.message('reply', 'Confirmed', 100, '#047857')}`,

    update(c) {
        c.attr('buy', 'fill', c.p(0, 0.8, 0.9) * (1 - c.p(0, 1.3, 1.4)) > 0.5 ? '#064e3b' : '#047857');
        c.fly('send', 0, 1.4, 4, [SHOP_IN, SHOP]);
        const sent = c.p(0, 1.6, 2);
        const isDone = c.p(4, 3, 3.5);
        c.show('order', 1 - sent);
        c.show('waiting', sent * (1 - isDone));
        c.show('done', isDone);

        HELPERS.forEach((h, i) => {
            const step = i + 1;
            const near = [HELPER_X - 120, lerp(215, h.y, 0.85)];
            c.fly(`${h.key}Ask`, step, 0.4, 2.4, [SHOP, near]);
            c.fly(`${h.key}Answer`, step, 3, 5, [near, SHOP]);
            const isActive = c.p(step, 0.3, 0.6) > 0.5 && c.p(step + 1, 0, 0.3) < 0.5;
            c.attr(`${h.key}Box`, 'opacity', isActive || c.p(4, 0, 0.5) > 0.5 ? 1 : 0.55);
            c.attr(`${h.key}Wire`, 'stroke', isActive ? '#38bdf8' : '#334155');
            c.show(`${h.key}Ok`, c.p(step, 2.6, 3));
        });
        c.fly('reply', 4, 0.6, 3, [SHOP, SHOP_IN]);
    }
};
