/**
 * Scenes for Chapter 2: URL Anatomy
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';

const shoe = (x, y, color, label) => `
    <g transform="translate(${x} ${y})">
        <path d="M -24 10 V -12 Q -16 -6 -8 -10 Q -2 0 14 0 Q 24 2 24 10 Z" fill="${color}"/>
        <rect x="-25" y="10" width="50" height="5" rx="2.5" fill="#f8fafc"/>
        ${label ? `<text y="32" text-anchor="middle" font-size="13" font-weight="700" fill="#f8fafc">${label}</text>` : ''}
    </g>`;

const hat = (x, y) => `<g transform="translate(${x} ${y})"><path d="M -14 6 V -6 Q -14 -16 0 -16 Q 14 -16 14 -6 V 6 Z" fill="#64748b"/><rect x="-24" y="5" width="48" height="6" rx="3" fill="#475569"/></g>`;
const bag = (x, y) => `<g transform="translate(${x} ${y})"><path d="M -9 -8 A 9 10 0 0 1 9 -8" fill="none" stroke="#475569" stroke-width="4"/><rect x="-17" y="-8" width="34" height="24" rx="4" fill="#64748b"/></g>`;

// =====================================================================
// 1. What the browser does with each part
// =====================================================================

const PART_STYLES = [
    { text: 'https://', fill: '#0e7490' },
    { text: 'www.shop.example', fill: '#047857' },
    { text: ':443', fill: '#b45309' },
    { text: '/shoes', fill: '#1d4ed8' },
    { text: '?sort=price', fill: '#7e22ce' },
    { text: '#reviews', fill: '#be123c' }
];
const STRIP_Y = 42;
const CHAR_WIDTH = 9.6;
const PARTS = (() => {
    const widths = PART_STYLES.map(part => part.text.length * CHAR_WIDTH + 16);
    let x = (900 - widths.reduce((sum, w) => sum + w, 0) - 4 * (widths.length - 1)) / 2;
    return PART_STYLES.map((part, i) => {
        const placed = { ...part, w: widths[i], x: x + widths[i] / 2 };
        x += widths[i] + 4;
        return placed;
    });
})();

const partTile = (k, part) => `
    <g data-k="${k}" opacity="0">
        <rect x="${-part.w / 2}" y="-18" width="${part.w}" height="36" rx="7" fill="${part.fill}" stroke="#ffffff" stroke-opacity="0.35"/>
        <text y="6" text-anchor="middle" font-size="16" font-weight="700" font-family="${MONO}" fill="#ffffff" textLength="${part.text.length * CHAR_WIDTH}">${part.text}</text>
    </g>`;

const LAPTOP_EDGE = [300, 272];
const LAPTOP_MID = [155, 262];
const DNS_MID = [400, 148];
const DOOR_443 = [533, 272];
const SHELF_SHOES = [640, 272];
const SHOE_SLOTS = [[705, 265], [772, 265], [838, 265]];
// Starting slot for each shoe, and where it belongs when sorted by price.
const SHOES = [
    { color: '#f97316', price: '$80', from: 0, to: 2 },
    { color: '#22c55e', price: '$35', from: 1, to: 0 },
    { color: '#38bdf8', price: '$50', from: 2, to: 1 }
];

export const urlPartsScene = {
    label: 'Animation: a web address splits into six parts. The browser uses each part in turn: how to talk, which site, which door, which page, which options, and where to scroll.',
    width: 900,
    height: 460,
    steps: [
        { title: 'One address, six parts', text: 'It looks like one long line, but your browser reads it as separate instructions.', seconds: 5.5, follow: [[0, 300], [1, 300], [4, 600]] },
        { title: 'https:// says how to talk', text: 'It tells the browser to use a private, scrambled connection. That is why you see a padlock.', seconds: 5.5, follow: [[0, 600], [0.8, 260], [5, 230]] },
        { title: 'www.shop.example says which site', text: 'The browser asks DNS, the internet\'s phone book, for this site\'s number. Now it knows where the shop\'s server is.', seconds: 7, follow: [[0, 230], [1.2, 330], [3, 430], [5, 600]] },
        { title: ':443 says which door', text: 'A server has many numbered doors, called ports. Door 443 is the usual one for https, so browsers leave it out of the address bar.', seconds: 6, follow: [[0, 600], [1, 500], [2.4, 600]] },
        { title: '/shoes says which page', text: 'This is the path. Like a shelf label, it tells the server what you want to see.', seconds: 6, follow: [[0, 600], [2, 690]] },
        { title: '?sort=price adds your choices', text: 'This is the query. It passes extra details to the server, such as a search word, a filter or a sort order.', seconds: 6.5, follow: [[0, 690]] },
        { title: '#reviews says where to scroll', text: 'The page comes back, and the browser jumps to the reviews. The server never gets this last part. More on that below.', seconds: 7, follow: [[0, 690], [0.6, 600], [2.6, 230]] }
    ],
    art: `
        <rect width="900" height="460" fill="#0b1226"/>
        <rect x="120" y="16" width="660" height="52" rx="26" fill="#1e293b" stroke="#475569" stroke-width="2"/>

        <path data-k="line" d="M 300 272 H 520" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        <g data-k="tunnel" opacity="0">
            <path d="M 300 272 H 520" stroke="#16a34a" stroke-width="44" stroke-opacity="0.2"/>
            <path d="M 300 250 H 520 M 300 294 H 520" stroke="#22c55e" stroke-width="2.5"/>
        </g>

        <!-- DNS -->
        <g data-k="dns" opacity="0"><g transform="translate(340 98)">
            <rect width="120" height="96" rx="10" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
            <text x="60" y="24" text-anchor="middle" font-size="15" font-weight="700" fill="#fcd34d">DNS</text>
            <rect x="12" y="34" width="96" height="50" rx="4" fill="#fffbeb"/>
            <path d="M 60 34 V 84" stroke="#d97706"/>
            <path d="M 19 46 H 53 M 19 58 H 53 M 19 70 H 53 M 67 46 H 101 M 67 70 H 101" stroke="#d6a24c" stroke-width="3"/>
            <rect data-k="dnsHit" x="64" y="52" width="41" height="12" rx="3" fill="#f59e0b" opacity="0"/>
        </g></g>

        <!-- Shop server -->
        <g data-k="shop" opacity="0.25">
            <rect x="520" y="104" width="365" height="330" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
            <text x="702" y="132" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">The shop's server</text>
            <text data-k="shopNumber" x="702" y="152" text-anchor="middle" font-size="14" font-family="${MONO}" fill="#fcd34d"></text>
        </g>
        <g data-k="doors" opacity="0.25">
            ${[[172, '80'], [244, '443'], [316, '22']].map(([y, n]) => `
                <rect ${n === '443' ? 'data-k="door"' : ''} x="520" y="${y}" width="28" height="56" rx="4" fill="#7c2d12" stroke="#d6a24c" stroke-width="2"/>
                <text x="560" y="${y + 33}" font-size="14" font-weight="700" font-family="${MONO}" fill="#cbd5e1">${n}</text>`).join('')}
        </g>
        <g data-k="shelves" opacity="0">
            ${[[166, '/hats'], [246, '/shoes'], [326, '/bags']].map(([y, name]) => `
                <rect ${name === '/shoes' ? 'data-k="shoeShelf"' : ''} x="604" y="${y}" width="266" height="72" rx="8" fill="#0f172a" stroke="#334155" stroke-width="2"/>
                <text x="614" y="${y + 42}" font-size="14" font-weight="700" font-family="${MONO}" fill="#93c5fd">${name}</text>`).join('')}
            ${hat(710, 204)}${hat(785, 204)}
            ${bag(710, 360)}${bag(785, 360)}
            ${SHOES.map((s, i) => `<g data-k="shoe${i}">${shoe(0, 0, s.color, s.price)}</g>`).join('')}
        </g>

        ${art.laptop(30, 180, 250, 170, `
            <rect width="234" height="28" fill="#e2e8f0"/>
            <rect x="10" y="5" width="214" height="18" rx="9" fill="#ffffff" stroke="#94a3b8"/>
            <g transform="translate(24 14)">${art.padlock('lock')}</g>
            <text x="36" y="18" font-size="13" fill="#0f172a">www.shop.example</text>
            <svg y="28" width="234" height="126" viewBox="0 0 234 126">
                <text data-k="blank" x="117" y="66" text-anchor="middle" font-size="14" fill="#64748b">Waiting...</text>
                <g data-k="shopPage" opacity="0"><g data-k="scroller">
                    <rect width="234" height="300" fill="#ffffff"/>
                    <text x="14" y="26" font-size="16" font-weight="700" fill="#0f172a">Shoes</text>
                    ${shoe(45, 60, '#22c55e')}${shoe(117, 60, '#38bdf8')}${shoe(189, 60, '#f97316')}
                    <text x="45" y="96" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">$35</text>
                    <text x="117" y="96" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">$50</text>
                    <text x="189" y="96" text-anchor="middle" font-size="13" font-weight="700" fill="#0f172a">$80</text>
                    <rect y="126" width="234" height="174" fill="#fff1f2"/>
                    <text x="14" y="154" font-size="16" font-weight="700" fill="#9f1239">Reviews</text>
                    <text x="14" y="182" font-size="14" fill="#f59e0b">★★★★★</text>
                    <text x="90" y="182" font-size="13" fill="#0f172a">Very comfy!</text>
                    <text x="14" y="208" font-size="14" fill="#f59e0b">★★★★</text>
                    <text x="90" y="208" font-size="13" fill="#0f172a">Nice color</text>
                </g></g>
            </svg>`)}
        <text x="155" y="390" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>

        ${PARTS.map((part, i) => partTile(`tile${i}`, part)).join('')}
        ${PARTS.map((part, i) => partTile(`part${i}`, part)).join('')}
        ${art.message('privateTag', 'Use a private line', 160, '#0e7490')}
        ${art.message('answer', '203.0.113.20', 130, '#fef3c7', '#92400e')}
        ${art.page('pageBack', '#1d4ed8')}`,

    update(c) {
        // Strip: parts pop in, then only the one in use stays bright
        PARTS.forEach((part, i) => {
            const pop = c.p(0, 0.4 + i * 0.65, 0.9 + i * 0.65);
            const started = c.p(1, 0, 0.4);
            const inUse = c.p(i + 1, 0, 0.4) * (1 - (i < 5 ? c.p(i + 2, 0, 0.4) : 0));
            c.place(`tile${i}`, part.x, STRIP_Y, lerp(0.5, 1, pop) * (1 + inUse * 0.06));
            c.show(`tile${i}`, pop * lerp(1, lerp(0.3, 1, inUse), started));
        });

        // https
        const flight = (i, from, to, points) => c.fly(`part${i}`, i + 1, from, to, [[PARTS[i].x, STRIP_Y], ...points]);
        flight(0, 0.6, 2.4, [LAPTOP_MID]);
        const secure = c.p(1, 2.4, 3.2);
        c.show('lock', secure);
        c.place('lock', 0, 0, 1 + Math.sin(secure * Math.PI) * 1.4);
        c.place('privateTag', LAPTOP_MID[0], LAPTOP_MID[1] + 46);
        c.show('privateTag', secure * (1 - c.p(2, 0, 0.5)));

        // host name
        c.show('dns', c.p(2, 0, 0.5) * (1 - c.p(3, 0, 0.5)));
        flight(1, 0.6, 2.4, [DNS_MID]);
        c.show('dnsHit', c.p(2, 2.4, 2.8));
        c.fly('answer', 2, 3.1, 5.2, [DNS_MID, [700, 148]]);
        const found = c.p(2, 5, 5.5);
        c.show('shop', lerp(0.25, 1, found));
        c.text('shopNumber', found > 0.5 ? '203.0.113.20' : '');

        // port
        c.show('doors', lerp(0.25, 1, c.p(3, 0, 0.5)));
        flight(2, 0.6, 2.4, [[430, 272], DOOR_443]);
        const open = c.p(3, 2.5, 3.1);
        c.attr('door', 'fill', open > 0.5 ? '#16a34a' : '#7c2d12');
        c.attr('door', 'width', lerp(28, 10, open));
        c.show('tunnel', c.p(3, 3.2, 4));

        // path
        c.show('shelves', c.p(4, 0, 0.6));
        flight(3, 0.6, 3, [[430, 272], DOOR_443, SHELF_SHOES]);
        c.attr('shoeShelf', 'stroke', c.linear(4, 3, 3.1) >= 1 ? '#60a5fa' : '#334155');
        c.attr('shoeShelf', 'stroke-width', c.linear(4, 3, 3.1) >= 1 ? 4 : 2);

        // query: the shoes swap places
        flight(4, 0.6, 2.6, [[430, 272], [640, 226]]);
        const sort = c.p(5, 3, 4.4);
        SHOES.forEach((s, i) => {
            const [x0, y0] = SHOE_SLOTS[s.from];
            const [x1] = SHOE_SLOTS[s.to];
            const lift = Math.sin(sort * Math.PI) * (i === 0 ? 14 : -12);
            c.place(`shoe${i}`, lerp(x0, x1, sort), y0 + 6 + lift);
        });

        // fragment
        c.fly('pageBack', 6, 0.4, 2.4, [SHELF_SHOES, LAPTOP_EDGE, LAPTOP_MID]);
        const arrived = c.p(6, 2.4, 2.8);
        c.show('shopPage', arrived);
        c.show('blank', 1 - arrived);
        flight(5, 3, 4.4, [LAPTOP_MID]);
        c.place('scroller', 0, lerp(0, -126, c.p(6, 4.4, 5.6)));
    }
};

// =====================================================================
// 2. The # part stays in the browser
// =====================================================================

const BROWSER_OUT = [400, 225];
const SERVER_IN = [640, 225];

export const fragmentScene = {
    label: 'Animation: the browser removes the # part of an address before sending the request. The server log shows only the rest. The browser then uses the # part to scroll the page.',
    width: 860,
    height: 440,
    steps: [
        { title: 'You open a link with a # part', text: 'The address ends in #reviews. That last part is called the fragment.', seconds: 5, follow: [[0, 215]] },
        { title: 'The browser cuts it off', text: 'Before sending anything, the browser removes the # and everything after it, and keeps that part for itself.', seconds: 5.5, follow: [[0, 215]] },
        { title: 'Only the rest is sent', text: 'Look at the server\'s log. It received the page address, but not #reviews. It has no idea that part existed.', seconds: 6.5, follow: [[0, 215], [0.8, 300], [3, 640]] },
        { title: 'The server sends the whole page', text: 'It cannot send just the reviews, because it was never told you wanted them.', seconds: 5, follow: [[0, 640], [0.6, 640], [3, 215]] },
        { title: 'The browser scrolls to the spot', text: 'Now it uses the part it kept. It finds the section named reviews and moves the page there.', seconds: 5.5, follow: [[0, 215]] },
        { title: 'Change only the # part', text: 'Clicking a link to #size just scrolls again. Nothing is sent, so the server\'s log stays the same.', seconds: 7, follow: [[0, 215], [3.6, 215], [5, 640]] }
    ],
    art: `
        <rect width="860" height="440" fill="#0b1226"/>
        <path d="M 400 225 H 620" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${art.laptop(40, 60, 340, 245, `
            <rect width="324" height="36" fill="#e2e8f0"/>
            <rect x="10" y="7" width="304" height="22" rx="11" fill="#ffffff" stroke="#94a3b8"/>
            <text x="24" y="23" font-size="14" font-family="${MONO}" fill="#0f172a" textLength="168">shop.example/boots?id=25</text>
            <rect data-k="fragMark" x="196" y="9" width="72" height="18" rx="5" fill="#fecdd3" opacity="0"/>
            <text data-k="fragText" x="200" y="23" font-size="14" font-weight="700" font-family="${MONO}" fill="#be123c">#reviews</text>
            <svg y="36" width="324" height="193" viewBox="0 0 324 193">
                <text data-k="waiting" x="162" y="100" text-anchor="middle" font-size="15" fill="#64748b" opacity="0">Waiting for the page...</text>
                <g data-k="product" opacity="0"><g data-k="pageScroll">
                    <rect width="324" height="620" fill="#ffffff"/>
                    <rect width="324" height="38" fill="#1e3a8a"/>
                    <text x="16" y="25" font-size="16" font-weight="700" fill="#ffffff">Hiking Boots</text>
                    <g transform="translate(100 115) scale(2)">${shoe(0, 0, '#92400e')}</g>
                    <text x="190" y="105" font-size="20" font-weight="700" fill="#0f172a">$90</text>
                    <text data-k="sizeLink" x="190" y="135" font-size="14" fill="#1d4ed8" text-decoration="underline">Size guide</text>
                    <rect y="193" width="324" height="193" fill="#f0fdf4"/>
                    <text x="16" y="226" font-size="17" font-weight="700" fill="#166534">Size guide</text>
                    <text x="16" y="260" font-size="14" fill="#0f172a">Small: 38 to 40</text>
                    <text x="16" y="284" font-size="14" fill="#0f172a">Medium: 41 to 43</text>
                    <text x="16" y="308" font-size="14" fill="#0f172a">Large: 44 to 46</text>
                    <rect y="386" width="324" height="234" fill="#fff1f2"/>
                    <text x="16" y="419" font-size="17" font-weight="700" fill="#9f1239">Reviews</text>
                    <text x="16" y="453" font-size="15" fill="#f59e0b">★★★★★</text><text x="106" y="453" font-size="14" fill="#0f172a">Dry feet all day</text>
                    <text x="16" y="481" font-size="15" fill="#f59e0b">★★★★</text><text x="106" y="481" font-size="14" fill="#0f172a">Great grip</text>
                    <text x="16" y="509" font-size="15" fill="#f59e0b">★★★★★</text><text x="106" y="509" font-size="14" fill="#0f172a">Worth it</text>
                    <text x="308" y="419" text-anchor="end" font-size="14" fill="#1d4ed8" text-decoration="underline">Size guide</text>
                </g></g>
                <g data-k="cursor" opacity="0"><path d="M 0 0 V 18 L 5 13 L 9 21 L 13 19 L 9 11 H 16 Z" fill="#0f172a" stroke="#ffffff" stroke-width="1.2"/></g>
            </svg>`)}
        <text x="210" y="352" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>

        <g data-k="pocket" opacity="0">
            <rect x="118" y="366" width="184" height="56" rx="10" fill="#1e293b" stroke="#fb7185" stroke-width="2" stroke-dasharray="6 5"/>
            <text x="132" y="399" font-size="14" fill="#fda4af">Kept here:</text>
        </g>
        <g data-k="kept" opacity="0">
            <rect x="-44" y="-15" width="88" height="30" rx="7" fill="#be123c"/>
            <text y="5" text-anchor="middle" font-size="14" font-weight="700" font-family="${MONO}" fill="#ffffff">#reviews</text>
        </g>
        <g data-k="scissors" opacity="0">
            ${['bladeLeft', 'bladeRight'].map((k, i) => {
                const side = i === 0 ? 1 : -1;
                return `<g data-k="${k}"><path d="M 0 0 L ${-3 * side} -44 L ${4 * side} -4 Z" fill="#64748b" stroke="#334155"/><path d="M 0 0 L ${9 * side} 16" stroke="#e11d48" stroke-width="5" stroke-linecap="round"/><ellipse cx="${13 * side}" cy="26" rx="8" ry="11" fill="none" stroke="#e11d48" stroke-width="5"/></g>`;
            }).join('')}
            <circle r="4" fill="#1e293b"/>
        </g>

        ${art.rack(620, 130, 100, 5, 'Server')}
        <g>
            <rect x="585" y="344" width="250" height="78" rx="8" fill="#020617" stroke="#475569" stroke-width="2"/>
            <text x="600" y="367" font-size="14" font-weight="700" fill="#e2e8f0">Server log</text>
            <text data-k="log" x="600" y="396" font-size="14" font-family="${MONO}" fill="#34d399"></text>
        </g>
        <g data-k="nothing" opacity="0">
            <rect x="735" y="180" width="112" height="60" rx="10" fill="#065f46"/>
            <text x="791" y="205" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Nothing new</text>
            <text x="791" y="225" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">arrived</text>
        </g>
        ${art.message('ask', 'GET /boots?id=25', 160, '#0e7490')}
        ${art.page('whole', '#1e3a8a')}`,

    update(c) {
        // The # part lights up, gets cut, and drops into the browser's pocket
        c.show('fragMark', c.p(0, 1.6, 2.2) * (1 - c.p(1, 1.9, 2)));
        const cut = c.linear(1, 1.9, 2) >= 1;
        const backInBar = c.linear(4, 2.9, 3) >= 1;
        c.show('fragText', cut && !backInBar ? 0.2 : 1);
        c.text('fragText', c.linear(5, 1.9, 2) >= 1 ? '#size' : '#reviews');
        c.show('scissors', c.p(1, 0.5, 0.8) * (1 - c.p(1, 2.1, 2.5)));
        c.place('scissors', 243, lerp(172, 124, c.p(1, 0.6, 1.5)));
        const openAngle = lerp(20, 0, c.p(1, 1.6, 2));
        c.place('bladeLeft', 0, 0, 1, -openAngle);
        c.place('bladeRight', 0, 0, 1, openAngle);
        c.show('pocket', c.p(1, 1.6, 2.2) * (1 - c.p(4, 3, 3.5)));
        const drop = c.p(1, 2, 3.4);
        const use = c.p(4, 1, 2.6);
        c.place('kept', lerp(lerp(285, 252, drop), 220, use), lerp(lerp(86, 394, drop), 190, use));
        c.show('kept', (cut ? 1 : 0) * (1 - c.p(4, 2.6, 3)));

        // Only the rest travels
        c.show('waiting', c.p(2, 0, 0.4) * (1 - c.p(3, 2.8, 3.1)));
        c.fly('ask', 2, 0.6, 3, [BROWSER_OUT, SERVER_IN]);
        c.type('log', 'GET /boots?id=25', c.linear(2, 3.2, 4.4));

        // Whole page comes back
        c.fly('whole', 3, 0.6, 3, [SERVER_IN, BROWSER_OUT, [300, 200]]);
        c.show('product', c.p(3, 2.8, 3.2));

        // Scroll to reviews, then click a link that changes only the # part
        const toReviews = c.p(4, 3, 4.4);
        const toSize = c.p(5, 2, 3.4);
        c.place('pageScroll', 0, lerp(lerp(0, -386, toReviews), -193, toSize));
        c.show('cursor', c.p(5, 0.4, 0.8) * (1 - c.p(5, 2.6, 3)));
        c.place('cursor', lerp(200, 270, c.p(5, 0.6, 1.7)), lerp(130, 32, c.p(5, 0.6, 1.7)));
        c.show('nothing', c.p(5, 4.4, 4.9));
    }
};
