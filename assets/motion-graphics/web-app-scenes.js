/**
 * Scenes for Chapter 1: How Web Apps Work
 */
import { art, lerp } from './scene-player.js?v=20261201b';

// =====================================================================
// 1. Static website vs. web application
// =====================================================================

const bakeryPage = k => `
    <g data-k="${k}" opacity="0">
        <rect width="224" height="128" rx="4" fill="#fffbeb"/>
        <rect width="224" height="34" fill="#b45309"/>
        <text x="12" y="23" font-size="16" font-weight="700" fill="#ffffff">Sunrise Bakery</text>
        <text x="12" y="62" font-size="14" fill="#451a03">Fresh bread daily</text>
        <text x="12" y="84" font-size="14" fill="#451a03">Open 7am to 5pm</text>
        <g transform="translate(178 84)">
            <path d="M -32 18 Q -38 -22 0 -22 Q 38 -22 32 18 Z" fill="#d97706"/>
            <path d="M -16 -12 L -8 4 M 0 -15 L 6 2 M 15 -11 L 20 4" stroke="#fde68a" stroke-width="4" stroke-linecap="round"/>
        </g>
    </g>`;

const openingPage = k => `<text data-k="${k}" x="112" y="70" text-anchor="middle" font-size="14" fill="#64748b" opacity="0">Opening the bakery site...</text>`;

const signInPage = (k, nameKey) => `
    <g data-k="${k}" opacity="0">
        <rect width="224" height="128" rx="4" fill="#ffffff"/>
        <text x="16" y="28" font-size="16" font-weight="700" fill="#0f172a">Sign in to QuickBite</text>
        <rect x="16" y="42" width="192" height="30" rx="6" fill="#f1f5f9" stroke="#94a3b8"/>
        <text data-k="${nameKey}" x="26" y="62" font-size="14" fill="#0f172a"></text>
        <rect x="16" y="84" width="192" height="30" rx="6" fill="#16a34a"/>
        <text x="112" y="104" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Sign in</text>
    </g>`;

const personalPage = (k, name, line, cardTitle, cardText, accent) => `
    <g data-k="${k}" opacity="0">
        <rect width="224" height="128" rx="4" fill="#ffffff"/>
        <rect width="224" height="34" fill="${accent}"/>
        <text x="12" y="23" font-size="16" font-weight="700" fill="#ffffff">Hi ${name}!</text>
        <text x="12" y="54" font-size="14" fill="#0f172a">${line}</text>
        <rect x="12" y="66" width="200" height="52" rx="8" fill="#f1f5f9" stroke="#cbd5e1"/>
        <text x="24" y="88" font-size="14" font-weight="700" fill="#0f172a">${cardTitle}</text>
        <text x="24" y="107" font-size="13" fill="#475569">${cardText}</text>
    </g>`;

const ALICE = [225, 100];
const BOB = [225, 305];
const SERVER = [555, 205];
const STORE = [725, 205];

export const staticVsWebAppScene = {
    label: 'Animation: a bakery website sends Alice and Bob the same page. A food app looks each of them up in a database and sends two different pages.',
    width: 800,
    height: 430,
    steps: [
        { title: 'Alice and Bob open a bakery website', text: 'Each browser sends a short message to the bakery\'s server: "Please send me your page."', seconds: 5, follow: [[0, 210], [1.4, 210], [3.4, 560]] },
        { title: 'The server sends a ready-made page', text: 'The page is a file that was written earlier. The server just makes a copy for each visitor.', seconds: 5.5, follow: [[0, 600], [1.8, 600], [4, 210]] },
        { title: 'Everyone gets the same page', text: 'Alice and Bob see exactly the same thing. This is a static website: it does not know who is visiting.', seconds: 4.5, follow: [[0, 210]] },
        { title: 'Now they sign in to a food app', text: 'This time they tell the server who they are. Each message carries a name.', seconds: 6, follow: [[0, 210], [3, 210], [5.2, 560]] },
        { title: 'The server looks up each person', text: 'It asks its database for that person\'s saved details. Alice has three orders. Bob has none yet.', seconds: 7, follow: [[0, 600], [7, 600]] },
        { title: 'Each person gets their own page', text: 'The server builds a fresh page from what it found. This is a web application: what you see depends on who you are and what you do.', seconds: 6.5, follow: [[0, 600], [0.6, 600], [2.6, 210]] }
    ],
    art: `
        <rect width="800" height="430" fill="#0b1226"/>
        <path d="M 363 100 C 430 100 440 190 495 200 M 363 305 C 430 305 440 220 495 210" fill="none" stroke="#1e293b" stroke-width="5"/>
        ${art.person(46, 110, '#db2777', 'Alice')}
        ${art.person(46, 315, '#2563eb', 'Bob')}
        ${art.laptop(105, 28, 240, 144, openingPage('aliceOpening') + bakeryPage('aliceBakery') + signInPage('aliceSignIn', 'aliceName') + personalPage('aliceApp', 'Alice', '3 past orders', 'Pasta is on its way', 'Arriving in 8 minutes', '#db2777'))}
        ${art.laptop(105, 233, 240, 144, openingPage('bobOpening') + bakeryPage('bobBakery') + signInPage('bobSignIn', 'bobName') + personalPage('bobApp', 'Bob', 'No orders yet', 'New here?', 'Try our pizza, 20% off', '#2563eb'))}
        ${art.rack(495, 118, 120, 5, 'Server')}
        <g data-k="file">
            <rect x="695" y="160" width="62" height="80" rx="5" fill="#fffbeb" stroke="#d97706" stroke-width="2"/>
            <rect x="695" y="160" width="62" height="16" rx="5" fill="#b45309"/>
            <path d="M 705 190 H 747 M 705 202 H 747 M 705 214 H 732" stroke="#d6a24c" stroke-width="3"/>
            <text x="726" y="264" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">One saved page</text>
        </g>
        <g data-k="db" opacity="0">${art.database(680, 145, 90, 115, 'Database')}</g>
        <g data-k="same" opacity="0">
            <rect x="-62" y="-19" width="124" height="38" rx="19" fill="#b45309"/>
            <text y="6" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">Same page</text>
        </g>
        <g data-k="different" opacity="0">
            <rect x="-85" y="-19" width="170" height="38" rx="19" fill="#059669"/>
            <text y="6" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">Different pages</text>
        </g>
        ${art.message('askA', 'Your page, please', 150, '#475569')}
        ${art.message('askB', 'Your page, please', 150, '#475569')}
        ${art.page('copyA', '#b45309')}${art.page('copyB', '#b45309')}
        ${art.message('loginA', "I'm Alice", 100, '#db2777')}
        ${art.message('loginB', "I'm Bob", 100, '#2563eb')}
        ${art.message('lookA', 'Find Alice', 110, '#db2777')}
        ${art.message('lookB', 'Find Bob', 110, '#2563eb')}
        ${art.message('rowA', '3 orders', 100, '#f8fafc', '#9d174d')}
        ${art.message('rowB', '0 orders', 100, '#f8fafc', '#1e40af')}
        ${art.page('pageA', '#db2777')}${art.page('pageB', '#2563eb')}`,

    update(c) {
        // Steps 1 and 2: two requests, two identical copies
        c.fly('askA', 0, 1.2, 3.8, [ALICE, SERVER]);
        c.fly('askB', 0, 1.5, 4.1, [BOB, SERVER]);
        c.fly('copyA', 1, 0.6, 3.6, [STORE, SERVER, ALICE]);
        c.fly('copyB', 1, 1.2, 4.2, [STORE, SERVER, BOB]);
        const signIn = c.p(3, 0, 0.6);
        c.show('aliceOpening', c.p(0, 0.5, 0.9) * (1 - c.p(1, 3.4, 3.8)));
        c.show('bobOpening', c.p(0, 0.8, 1.2) * (1 - c.p(1, 4, 4.4)));
        c.show('aliceBakery', c.p(1, 3.4, 4) * (1 - signIn));
        c.show('bobBakery', c.p(1, 4, 4.6) * (1 - signIn));

        const same = c.p(2, 0.3, 0.8) * (1 - signIn);
        c.show('same', same);
        c.place('same', 225, 208, lerp(0.6, 1, same));

        // Step 4: the saved page is swapped for a database, and both sign in
        c.show('file', 1 - signIn);
        c.show('db', signIn);
        c.type('aliceName', 'alice', c.linear(3, 0.9, 1.8));
        c.type('bobName', 'bob', c.linear(3, 1.2, 1.9));
        c.fly('loginA', 3, 2.6, 5, [ALICE, SERVER]);
        c.fly('loginB', 3, 2.9, 5.3, [BOB, SERVER]);

        // Step 5: one lookup per person
        c.fly('lookA', 4, 0.2, 1.7, [SERVER, STORE]);
        c.fly('rowA', 4, 1.8, 3.3, [STORE, SERVER]);
        c.fly('lookB', 4, 3.5, 5, [SERVER, STORE]);
        c.fly('rowB', 4, 5.1, 6.6, [STORE, SERVER]);

        // Step 6: two different pages
        c.fly('pageA', 5, 0.4, 2.6, [SERVER, ALICE]);
        c.fly('pageB', 5, 0.8, 3, [SERVER, BOB]);
        const aliceReady = c.p(5, 2.4, 3);
        const bobReady = c.p(5, 2.8, 3.4);
        c.show('aliceSignIn', signIn * (1 - aliceReady));
        c.show('bobSignIn', signIn * (1 - bobReady));
        c.show('aliceApp', aliceReady);
        c.show('bobApp', bobReady);
        const different = c.p(5, 3.8, 4.3);
        c.show('different', different);
        c.place('different', 225, 208, lerp(0.6, 1, different));
    }
};

// =====================================================================
// 2. Web application firewall
// =====================================================================

const letter = (k, w, lines, accent) => `
    <g data-k="${k}" opacity="0">
        <rect x="${-w / 2}" y="${-14 - lines.length * 10}" width="${w}" height="${28 + lines.length * 20}" rx="8" fill="#f8fafc" stroke="${accent}" stroke-width="2.5"/>
        ${lines.map((line, i) => `<text y="${5 + (i - (lines.length - 1) / 2) * 20}" text-anchor="middle" font-size="14" font-weight="600" fill="#0f172a">${line}</text>`).join('')}
    </g>`;

const FLOOD_TOTAL = 10;
const FLOOD_LIMIT = 4;
const ROAD_Y = 215;
const GATE_X = 400;
const SENDER_X = 125;
const FIREWALL_SERVER_X = 690;

export const firewallScene = {
    label: 'Animation: a firewall lets a normal request through, blocks an attack it recognises, blocks an unusually long request and slows down a flood of requests.',
    width: 800,
    height: 400,
    steps: [
        { title: 'A normal request', text: 'Someone asks for the menu. The firewall reads the request, finds nothing wrong and lets it through to the server.', seconds: 7.5, follow: [[0, 210], [1, 210], [2.6, 400], [4, 400], [5.4, 590]] },
        { title: 'A known attack', text: 'This request hides a database trick. It matches a rule on the firewall\'s list, so it is blocked. The server never sees it.', seconds: 8, follow: [[0, 210], [1, 210], [2.6, 490], [5.8, 490], [7, 260]] },
        { title: 'An unusual request', text: 'This one matches no rule, but it is far longer than normal. Odd signs add up to a suspicion score, and a high score gets blocked.', seconds: 8, follow: [[0, 210], [1, 210], [2.6, 490], [6, 490], [7, 260]] },
        { title: 'Too many requests', text: 'One visitor sends requests far faster than a person could. After a limit, the firewall tells them to slow down.', seconds: 8.5, follow: [[0, 260], [1.4, 490], [4.6, 490], [5.8, 330]] }
    ],
    art: `
        <rect width="800" height="400" fill="#0b1226"/>
        <rect y="${ROAD_Y - 32}" width="800" height="64" fill="#162036"/>
        <path d="M 0 ${ROAD_Y} H 800" stroke="#334155" stroke-width="3" stroke-dasharray="18 14"/>
        <g data-k="visitor">${art.person(62, 205, '#0891b2', 'Visitor')}</g>
        <g data-k="attacker" opacity="0">${art.hoodedPerson(62, 205, '#7f1d1d', '#1c1917', '#fca5a5', '#991b1b', 'Attacker')}</g>
        ${art.rack(650, 125, 110, 5, 'Server')}

        <!-- Gate -->
        <rect x="345" y="62" width="110" height="40" rx="8" fill="#4c1d95" stroke="#a78bfa" stroke-width="2"/>
        <text x="400" y="88" text-anchor="middle" font-size="16" font-weight="700" fill="#ffffff">Firewall</text>
        <rect x="346" y="102" width="16" height="196" fill="#5b21b6"/>
        <rect x="438" y="102" width="16" height="196" fill="#5b21b6"/>
        <circle data-k="light" cx="400" cy="122" r="11" fill="#475569"/>
        <g data-k="barrier"><rect x="-5" width="10" height="118" rx="5" fill="#f59e0b"/><path d="M 0 15 V 105" stroke="#7c2d12" stroke-width="10" stroke-dasharray="14 14"/></g>

        ${letter('normal', 150, ['Show me the menu'], '#10b981')}
        ${letter('reply', 110, ['The menu'], '#10b981')}
        ${letter('attack', 170, ['Show me the menu', "' OR 1=1 --"], '#ef4444')}
        ${letter('long', 200, ['AAAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAAA', 'AAAAAAAAAAAAAAAAAA'], '#f59e0b')}
        <rect data-k="scan" x="310" y="150" width="180" height="5" rx="2.5" fill="#0891b2" opacity="0"/>

        <g data-k="ruleCard" opacity="0">
            <rect x="480" y="16" width="200" height="90" rx="10" fill="#f8fafc"/>
            <text x="494" y="40" font-size="14" font-weight="700" fill="#0f172a">Rule list</text>
            <text x="494" y="64" font-size="13" fill="#475569">Folder trick: ../</text>
            <rect data-k="ruleHit" x="486" y="72" width="188" height="26" rx="5" fill="#fecaca" opacity="0"/>
            <text x="494" y="90" font-size="13" fill="#7f1d1d">Database trick: ' OR 1=1</text>
        </g>
        <g data-k="scoreCard" opacity="0">
            <rect x="480" y="16" width="200" height="90" rx="10" fill="#f8fafc"/>
            <text x="494" y="40" font-size="14" font-weight="700" fill="#0f172a">Suspicion score</text>
            <rect x="494" y="52" width="172" height="14" rx="7" fill="#e2e8f0"/>
            <rect data-k="scoreBar" x="494" y="52" width="0" height="14" rx="7" fill="#ef4444"/>
            <text data-k="scoreText" x="494" y="90" font-size="13" fill="#475569"></text>
        </g>
        <g data-k="countCard" opacity="0">
            <rect x="480" y="16" width="200" height="90" rx="10" fill="#f8fafc"/>
            <text x="494" y="40" font-size="14" font-weight="700" fill="#0f172a">Requests this second</text>
            <text data-k="countText" x="494" y="84" font-size="28" font-weight="800" fill="#0f172a"></text>
            <text x="590" y="82" font-size="14" fill="#475569">Limit: ${FLOOD_LIMIT}</text>
        </g>

        <g data-k="stamp" opacity="0">
            <rect x="-78" y="-21" width="156" height="42" rx="8" fill="#dc2626" stroke="#fecaca" stroke-width="2"/>
            <text data-k="stampText" y="6" text-anchor="middle" font-size="17" font-weight="800" fill="#ffffff"></text>
        </g>
        ${Array.from({ length: FLOOD_TOTAL }, (_, i) => `
            <g data-k="flood${i}" opacity="0">
                <rect x="-19" y="-13" width="38" height="26" rx="4" fill="#f8fafc" stroke="#f59e0b" stroke-width="2"/>
                <path d="M -19 -11 L 0 4 L 19 -11" fill="none" stroke="#f59e0b" stroke-width="2"/>
            </g>`).join('')}`,

    update(c) {
        // Who is sending
        const attackerIn = c.p(1, 0, 0.6);
        c.show('visitor', 1 - attackerIn);
        c.show('attacker', attackerIn);

        // Scan beam sweeps while a request stands in the gate
        const scan = [0, 1, 2].map(step => c.linear(step, 2.5, 4)).find(s => s > 0 && s < 1) || 0;
        c.show('scan', scan > 0 ? 1 : 0);
        c.attr('scan', 'y', 168 + 90 * Math.abs(Math.sin(scan * Math.PI * 2)));

        // Step 1: passes, and the server answers
        const enter = c.p(0, 4.3, 5.4);
        c.place('normal', lerp(lerp(SENDER_X, GATE_X, c.p(0, 0.6, 2.4)), FIREWALL_SERVER_X, enter), ROAD_Y);
        c.show('normal', c.p(0, 0.3, 0.6) * (1 - c.p(0, 5.2, 5.5)));
        c.place('reply', lerp(FIREWALL_SERVER_X, SENDER_X, c.p(0, 5.8, 7.2)), ROAD_Y);
        c.show('reply', c.p(0, 5.6, 5.9) * (1 - c.p(0, 7.1, 7.4)));

        // Steps 2 and 3: stopped, stamped, sent back
        [['attack', 1], ['long', 2]].forEach(([k, step]) => {
            c.place(k, lerp(lerp(SENDER_X, GATE_X, c.p(step, 0.8, 2.5)), SENDER_X + 20, c.p(step, 6, 7.4)), ROAD_Y);
            c.show(k, c.p(step, 0.5, 0.8) * (1 - c.p(step, 7.3, 7.7)));
        });
        c.show('ruleCard', c.p(1, 2.6, 3) * (1 - c.p(1, 7.4, 7.9)));
        c.show('ruleHit', c.p(1, 4, 4.4));
        const score = c.p(2, 3, 4.8);
        c.show('scoreCard', c.p(2, 2.6, 3) * (1 - c.p(2, 7.4, 7.9)));
        c.attr('scoreBar', 'width', 172 * score);
        c.text('scoreText', `${Math.round(score * 9)} points. Limit: 5`);

        // Step 4: a burst of small requests, only the first few get in
        let seen = 0;
        for (let i = 0; i < FLOOD_TOTAL; i++) {
            const t0 = 0.6 + i * 0.45;
            const allowed = i < FLOOD_LIMIT;
            const reach = c.linear(3, t0, t0 + 1.2);
            const after = c.p(3, t0 + 1.3, t0 + 2.3);
            if (reach >= 1) seen++;
            const pileX = 190 + ((i - FLOOD_LIMIT) % 3) * 48;
            const pileY = 300 + Math.floor((i - FLOOD_LIMIT) / 3) * 34;
            c.place(
                `flood${i}`,
                lerp(lerp(SENDER_X, GATE_X, reach), allowed ? FIREWALL_SERVER_X : pileX, after),
                lerp(ROAD_Y, allowed ? ROAD_Y : pileY, after)
            );
            c.show(`flood${i}`, (reach > 0 ? 1 : 0) * (allowed ? 1 - c.p(3, t0 + 2.2, t0 + 2.5) : 1));
        }
        c.show('countCard', c.p(3, 0.2, 0.6));
        c.text('countText', String(seen));
        c.attr('countText', 'fill', seen > FLOOD_LIMIT ? '#dc2626' : '#0f172a');

        // Stamp
        const blockedAttack = c.p(1, 4.6, 4.9) * (1 - c.p(1, 7.3, 7.7));
        const blockedLong = c.p(2, 5, 5.3) * (1 - c.p(2, 7.3, 7.7));
        const slowDown = c.p(3, 3.8, 4.1);
        const stamp = Math.max(blockedAttack, blockedLong, slowDown);
        c.text('stampText', slowDown > 0 ? 'Slow down (429)' : 'Blocked (403)');
        c.show('stamp', stamp);
        c.place('stamp', GATE_X, 328, lerp(1.6, 1, stamp), -5);

        // Gate light and barrier
        const open = Math.max(c.p(0, 4, 4.4) * (1 - c.p(0, 7.2, 7.5)), c.p(3, 0.8, 1.2) * (1 - c.p(3, 4, 4.4)));
        c.place('barrier', 459, 150, 1, -85 * open);
        c.attr('light', 'fill', stamp > 0.5 ? '#ef4444' : open > 0.5 ? '#34d399' : scan > 0 ? '#22d3ee' : '#475569');
    }
};

// =====================================================================
// 3. Opening a website, from typing the address to seeing the page
// =====================================================================

const LAPTOP_OUT = [335, 235];
const DNS = [455, 92];
const DOOR = [592, 235];
const WEB = [702, 235];
const DATA = [827, 235];
const SCRAMBLED = ['x9#f@!k2', 'Q7%z$p1w', '4%mT*r8?', 'h!2^Lc6+', 'Zk0@e~5y'];

export const openWebsiteScene = {
    label: 'Animation: what happens between typing a web address and seeing the page. The browser finds the address, connects securely, passes the firewall, the server fetches data, and the browser draws the page.',
    width: 900,
    height: 460,
    steps: [
        { title: 'You type an address and press Enter', text: 'The browser now has a name, academy.example, but computers find each other by number. It does not know where to go yet.', seconds: 5.5, camera: [180, 272, 600], follow: [[0, 190]] },
        { title: 'The browser looks up the number', text: 'It asks a directory service called DNS, which works like a phone book. DNS replies with the site\'s number, called an IP address.', seconds: 7, follow: [[0, 190], [1, 260], [2.8, 400], [4, 400], [5.8, 230]] },
        { title: 'The two sides set up a private line', text: 'The site proves who it is with a certificate. Then both sides agree on a secret code, so everything after this is scrambled. This is HTTPS, shown as a padlock.', seconds: 8.5, follow: [[0, 230], [0.8, 260], [2.2, 500], [3.2, 500], [5, 250], [8.5, 300]] },
        { title: 'The request travels and gets checked', text: 'The browser asks for the page. Anyone listening sees only scrambled text. At the site\'s door, the firewall unlocks the request, checks it and lets it in.', seconds: 8, follow: [[0, 300], [1, 350], [3, 470], [4.6, 600], [8, 630]] },
        { title: 'The server builds the page', text: 'The web server asks the database for the latest courses, then puts them together into a page.', seconds: 7.5, camera: [690, 252, 600], follow: [[0, 690]] },
        { title: 'The reply travels back', text: 'The finished page goes back through the same private line, scrambled the whole way.', seconds: 5, follow: [[0, 690], [0.6, 650], [2.4, 470], [4, 300], [5, 210]] },
        { title: 'The browser draws the page', text: 'First the words (HTML), then colors and layout (CSS), then pictures, and finally buttons that work (JavaScript). All of this usually takes about a second.', seconds: 8.5, camera: [180, 272, 600], follow: [[0, 190]] }
    ],
    art: `
        <rect width="900" height="460" fill="#0b1226"/>
        <path d="M -300 351 H 362" stroke="#4a3420" stroke-width="14"/>
        <path d="M 24 358 V 460 M 338 358 V 460" stroke="#33241a" stroke-width="14"/>

        <!-- The site -->
        <g data-k="site" opacity="0">
        <rect x="560" y="110" width="325" height="285" rx="14" fill="#111c33" stroke="#334155" stroke-width="2"/>
        <text x="722" y="140" text-anchor="middle" font-size="15" font-weight="700" fill="#cbd5e1">academy.example</text>
        <text x="594" y="374" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Firewall</text>
        <rect x="572" y="165" width="40" height="185" rx="8" fill="#4c1d95" stroke="#a78bfa" stroke-width="2"/>
        <path d="M 582 198 H 602 M 582 212 H 602 M 582 262 H 602 M 582 280 H 602 M 582 298 H 602 M 582 316 H 602 M 582 334 H 602" stroke="#7c3aed" stroke-width="6"/>
        <circle data-k="wafLight" cx="592" cy="180" r="7" fill="#475569"/>
        ${art.rack(652, 165, 100, 5, 'Web server')}
        ${art.database(785, 190, 84, 112, 'Database')}
        </g>

        <!-- DNS phone book -->
        <g data-k="dns" opacity="0"><g transform="translate(395 34)">
            <rect width="120" height="96" rx="10" fill="#1e293b" stroke="#f59e0b" stroke-width="2"/>
            <text x="60" y="24" text-anchor="middle" font-size="15" font-weight="700" fill="#fcd34d">DNS</text>
            <rect x="12" y="34" width="96" height="50" rx="4" fill="#fffbeb"/>
            <path d="M 60 34 V 84" stroke="#d97706"/>
            <path d="M 19 46 H 53 M 19 58 H 53 M 19 70 H 53 M 67 46 H 101 M 67 70 H 101" stroke="#d6a24c" stroke-width="3"/>
            <rect data-k="dnsHit" x="64" y="52" width="41" height="12" rx="3" fill="#f59e0b" opacity="0"/>
        </g></g>

        <!-- Private line -->
        <g data-k="tunnel" opacity="0">
            <path data-k="tunnelPath" d="M 343 235 H 572" stroke="#16a34a" stroke-width="52" stroke-opacity="0.22" fill="none"/>
            <path data-k="tunnelTop" d="M 343 209 H 572" stroke="#22c55e" stroke-width="2.5"/>
            <path data-k="tunnelBottom" d="M 343 261 H 572" stroke="#22c55e" stroke-width="2.5"/>
        </g>

        <!-- Person on the same Wi-Fi -->
        <g data-k="snoop" opacity="0">
            ${art.hoodedPerson(440, 380, '#3f3f46', '#18181b', '#e4e4e7', '#52525b', 'Someone listening')}
            <g data-k="snoopBubble" opacity="0">
                <path d="M 440 283 H 540 Q 548 283 548 291 V 317 Q 548 325 540 325 H 462 L 452 336 L 450 325 H 440 Q 432 325 432 317 V 291 Q 432 283 440 283 Z" fill="#f8fafc"/>
                <text data-k="snoopText" x="490" y="310" text-anchor="middle" font-size="15" font-weight="700" font-family="JetBrains Mono, monospace" fill="#b91c1c"></text>
            </g>
        </g>

        <!-- Your laptop -->
        ${art.laptop(38, 130, 285, 200, `
            <rect width="269" height="34" fill="#e2e8f0"/>
            <circle cx="13" cy="17" r="4" fill="#f87171"/><circle cx="26" cy="17" r="4" fill="#fbbf24"/><circle cx="39" cy="17" r="4" fill="#34d399"/>
            <rect data-k="addressBar" x="52" y="6" width="207" height="22" rx="11" fill="#ffffff" stroke="#94a3b8" stroke-width="1.5"/>
            <g transform="translate(66 17)">${art.padlock('lock')}</g>
            <text data-k="address" x="80" y="22" font-size="14" fill="#0f172a"></text>
            <g data-k="spinner" opacity="0"><circle r="16" fill="none" stroke="#cbd5e1" stroke-width="5"/><path d="M 0 -16 A 16 16 0 0 1 16 0" fill="none" stroke="#0ea5e9" stroke-width="5" stroke-linecap="round"/></g>
            <text data-k="status" x="134" y="152" text-anchor="middle" font-size="14" fill="#64748b" opacity="0"></text>

            <g data-k="htmlLayer" opacity="0">
                <text x="14" y="58" font-size="16" font-weight="700" fill="#0f172a">Academy</text>
                <text x="14" y="82" font-size="13" fill="#0f172a">Learn web security</text>
                <text x="14" y="104" font-size="13" fill="#0f172a">Path Traversal</text>
                <text x="14" y="126" font-size="13" fill="#0f172a">Access Control</text>
                <text x="14" y="150" font-size="13" fill="#1d4ed8" text-decoration="underline">Start</text>
            </g>
            <g data-k="cssLayer" opacity="0">
                <rect y="34" width="269" height="150" fill="#eef2ff"/>
                <rect y="34" width="269" height="38" fill="#4338ca"/>
                <text x="14" y="59" font-size="16" font-weight="700" fill="#ffffff">Academy</text>
                <text x="255" y="58" text-anchor="end" font-size="13" fill="#e0e7ff">Learn web security</text>
                <rect x="12" y="82" width="118" height="62" rx="8" fill="#ffffff" stroke="#c7d2fe"/>
                <rect x="139" y="82" width="118" height="62" rx="8" fill="#ffffff" stroke="#c7d2fe"/>
                <text x="71" y="136" text-anchor="middle" font-size="13" font-weight="600" fill="#312e81">Path Traversal</text>
                <text x="198" y="136" text-anchor="middle" font-size="13" font-weight="600" fill="#312e81">Access Control</text>
            </g>
            <g data-k="imageLayer" opacity="0">
                <path d="M 52 92 H 64 L 69 97 H 92 V 118 H 52 Z" fill="#f59e0b"/>
                <path d="M 190 105 V 99 A 8 8 0 0 1 206 99 V 105" fill="none" stroke="#059669" stroke-width="4"/>
                <rect x="184" y="104" width="28" height="18" rx="4" fill="#059669"/>
            </g>
            <g data-k="jsLayer" opacity="0">
                <rect data-k="startBtn" x="84" y="151" width="100" height="26" rx="13" fill="#16a34a"/>
                <text data-k="startText" x="134" y="169" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Start</text>
            </g>
            <g data-k="cursor" opacity="0"><path d="M 0 0 V 18 L 5 13 L 9 21 L 13 19 L 9 11 H 16 Z" fill="#0f172a" stroke="#ffffff" stroke-width="1.2"/></g>`)}
        <g data-k="enterKey" opacity="0">
            <rect x="-40" y="-16" width="80" height="32" rx="7" fill="#475569" stroke="#94a3b8" stroke-width="2"/>
            <text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Enter</text>
        </g>
        <g data-k="layerTag" opacity="0">
            <rect x="-85" y="-17" width="170" height="34" rx="17" fill="#0369a1"/>
            <text data-k="layerText" y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff"></text>
        </g>

        <!-- Messages -->
        ${art.message('dnsAsk', 'Where is academy.example?', 210, '#b45309')}
        ${art.message('dnsAnswer', '203.0.113.10', 124, '#fef3c7', '#92400e')}
        ${art.message('hello', 'Can we talk privately?', 178, '#0369a1')}
        <g data-k="cert" opacity="0">
            <rect x="-88" y="-28" width="176" height="56" rx="8" fill="#f8fafc" stroke="#16a34a" stroke-width="2.5"/>
            <text y="-6" text-anchor="middle" font-size="14" font-weight="700" fill="#14532d">Certificate</text>
            <text y="15" text-anchor="middle" font-size="14" fill="#14532d">I am academy.example</text>
        </g>
        <g data-k="request" opacity="0">
            <rect x="-66" y="-19" width="132" height="38" rx="8" fill="#f8fafc" stroke="#0ea5e9" stroke-width="2.5"/>
            <text data-k="requestText" y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#0f172a"></text>
        </g>
        <rect data-k="wafScan" x="526" y="200" width="132" height="5" rx="2.5" fill="#0891b2" opacity="0"/>
        <g data-k="approved" opacity="0"><circle r="17" fill="#16a34a"/><path d="M -8 0 L -2 7 L 9 -6" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></g>
        ${art.message('dbAsk', 'Courses?', 88, '#1d4ed8')}
        <g data-k="rows" opacity="0">
            <rect x="-56" y="-26" width="112" height="52" rx="7" fill="#dbeafe" stroke="#3b82f6"/>
            <text y="-5" text-anchor="middle" font-size="13" font-weight="600" fill="#1e3a8a">Path Traversal</text>
            <text y="14" text-anchor="middle" font-size="13" font-weight="600" fill="#1e3a8a">Access Control</text>
        </g>
        ${art.page('built', '#4338ca')}
        <g data-k="reply" opacity="0">
            <rect x="-66" y="-19" width="132" height="38" rx="8" fill="#f8fafc" stroke="#4338ca" stroke-width="2.5"/>
            <text data-k="replyText" y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#312e81"></text>
        </g>`,

    update(c) {
        const t = c.time();
        const scrambled = SCRAMBLED[Math.floor(t * 5) % SCRAMBLED.length];

        // 1. Typing
        c.type('address', 'academy.example', c.linear(0, 0.8, 2.8));
        const press = c.p(0, 3.5, 3.7) * (1 - c.p(0, 3.8, 4));
        c.place('enterKey', 180, 400 + press * 6, 1 - press * 0.06);
        c.show('enterKey', c.p(0, 2.8, 3.1) * (1 - c.p(1, 0, 0.5)));
        c.attr('addressBar', 'stroke', c.linear(0, 3.9, 4) === 0 ? '#0ea5e9' : '#94a3b8');

        // Waiting state stays until the page starts to appear
        const waiting = c.p(0, 4, 4.4) * (1 - c.p(6, 0.2, 0.5));
        c.show('spinner', waiting);
        c.place('spinner', 134, 100, 1, (t * 300) % 360);
        c.show('status', waiting);
        c.text('status', c.linear(2, 0, 0.1) === 0 ? 'Finding the site...' : c.linear(3, 0, 0.1) === 0 ? 'Connecting securely...' : 'Waiting for the page...');

        // The rest of the scene appears when its part of the story begins
        c.show('dns', c.p(1, 0, 0.6) * (1 - c.p(3, 0, 0.6)));
        c.show('site', c.p(1, 0, 0.6) * (1 - c.p(6, 0, 0.6)));

        // 2. DNS
        c.fly('dnsAsk', 1, 0.8, 2.8, [LAPTOP_OUT, DNS]);
        c.show('dnsHit', c.p(1, 3, 3.4) * (1 - c.p(2, 0, 0.5)));
        c.fly('dnsAnswer', 1, 3.8, 6, [DNS, LAPTOP_OUT]);

        // 3. Private line
        c.fly('hello', 2, 0.6, 2.4, [LAPTOP_OUT, DOOR]);
        c.fly('cert', 2, 2.8, 5, [DOOR, LAPTOP_OUT]);
        const line = c.p(2, 5.2, 6.8);
        c.show('tunnel', (line > 0 ? 1 : 0) * (1 - c.p(6, 0, 0.6)));
        [['tunnelPath', 235], ['tunnelTop', 209], ['tunnelBottom', 261]].forEach(([k, y]) => {
            c.attr(k, 'd', `M 343 ${y} H ${lerp(343, 572, line)}`);
        });
        c.show('lock', c.p(2, 6.6, 7.1));

        // 4. Request: scrambled inside the line, readable at the door
        const unlocked = c.linear(3, 3.8, 4) >= 1;
        c.place('request', lerp(lerp(LAPTOP_OUT[0], DOOR[0], c.p(3, 0.8, 3.6)), WEB[0], c.p(3, 6.4, 7.4)), 235);
        c.show('request', c.p(3, 0.5, 0.8) * (1 - c.p(3, 7.3, 7.7)));
        c.text('requestText', c.linear(3, 0.8, 0.9) === 0 || unlocked ? 'Page, please' : scrambled);
        const scan = c.linear(3, 4.2, 5.4);
        c.show('wafScan', scan > 0 && scan < 1 ? 1 : 0);
        c.attr('wafScan', 'y', 213 + 40 * Math.abs(Math.sin(scan * Math.PI * 2)));
        const ok = c.p(3, 5.5, 5.8);
        c.place('approved', 592, 190, lerp(1.6, 1, ok));
        c.show('approved', ok * (1 - c.p(3, 7.4, 7.9)));
        c.attr('wafLight', 'fill', ok > 0 ? '#34d399' : scan > 0 ? '#22d3ee' : '#475569');

        // The listener only ever sees scrambled text
        c.show('snoop', Math.max(c.p(2, 7, 7.6) * (1 - c.p(4, 0, 0.5)), c.p(5, 0.2, 0.7) * (1 - c.p(6, 0, 0.5))));
        c.show('snoopBubble', Math.max(c.p(3, 1.4, 1.8) * (1 - c.p(3, 3.7, 4)), c.p(5, 1.8, 2.1) * (1 - c.p(5, 4, 4.3))));
        c.text('snoopText', scrambled);

        // 5. Server and database
        c.fly('dbAsk', 4, 0.8, 2.4, [WEB, DATA]);
        c.fly('rows', 4, 2.8, 4.6, [DATA, WEB]);
        const built = c.p(4, 5, 5.6);
        c.place('built', WEB[0], 235, lerp(0.3, 1.35, built));
        c.show('built', built * (1 - c.p(5, 0.3, 0.6)));

        // 6. Reply
        const replyX = lerp(WEB[0], LAPTOP_OUT[0], c.p(5, 0.7, 4.2));
        c.place('reply', replyX, 235);
        c.show('reply', c.p(5, 0.4, 0.7) * (1 - c.p(5, 4.2, 4.6)));
        c.text('replyText', replyX > DOOR[0] || replyX < 345 ? 'Your page' : scrambled);

        // 7. Drawing the page
        const html = c.p(6, 0.4, 0.9);
        const css = c.p(6, 2.2, 2.8);
        const pictures = c.p(6, 4, 4.5);
        const buttons = c.p(6, 5.6, 6);
        c.show('htmlLayer', html * (1 - css));
        c.show('cssLayer', css);
        c.show('imageLayer', pictures);
        c.show('jsLayer', buttons);
        c.show('layerTag', html);
        c.place('layerTag', 180, 400);
        c.text('layerText', buttons > 0 ? 'Working buttons' : pictures > 0 ? 'Pictures' : css > 0 ? 'Colors and layout' : 'Words');
        c.show('cursor', buttons);
        c.place('cursor', lerp(235, 140, c.p(6, 6, 6.9)), lerp(110, 164, c.p(6, 6, 6.9)));
        const clicked = c.p(6, 7, 7.2) > 0.5;
        c.attr('startBtn', 'fill', clicked ? '#14532d' : '#16a34a');
        c.text('startText', clicked ? 'Started!' : 'Start');
    }
};
