/**
 * Scenes for Chapter 3 (HTTP), Chapter 4 (cookies) and Chapter 5 (security headers)
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';

/** A sheet of paper whose lines can be shown one at a time. Lines are keyed `${k}Line0`, `${k}Line1`, ... */
const paper = (k, w, h, lines, accent) => `
    <g data-k="${k}" opacity="0">
        <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="6" fill="#f8fafc" stroke="${accent}" stroke-width="3"/>
        ${lines.map(([text, color], i) => `<text data-k="${k}Line${i}" x="${-w / 2 + 12}" y="${-h / 2 + 26 + i * 22}" font-size="14" font-weight="600" font-family="${MONO}" fill="${color}" xml:space="preserve">${text}</text>`).join('')}
    </g>`;

/** Types a paper's lines one after another. */
const typeLines = (c, k, lines, step, from, secondsPerLine) => {
    lines.forEach(([text], i) => c.type(`${k}Line${i}`, text.replace(/&lt;/g, '<').replace(/&gt;/g, '>'), c.linear(step, from + i * secondsPerLine, from + (i + 0.9) * secondsPerLine)));
};

const browserBar = address => `
    <rect width="100%" height="34" fill="#e2e8f0"/>
    <circle cx="13" cy="17" r="4" fill="#f87171"/><circle cx="26" cy="17" r="4" fill="#fbbf24"/><circle cx="39" cy="17" r="4" fill="#34d399"/>
    <rect x="52" y="6" width="192" height="22" rx="11" fill="#ffffff" stroke="#94a3b8"/>
    <text x="64" y="22" font-size="13" fill="#0f172a">${address}</text>`;

// =====================================================================
// Chapter 3: a request and a response
// =====================================================================

const REQUEST_LINES = [['GET /about.html', '#6d28d9'], ['Host: bakery.example', '#0e7490']];
const RESPONSE_LINES = [['200 OK', '#047857'], ['Content-Type: text/html', '#0e7490'], ['', '#000'], ['&lt;h1&gt;Meet the baker', '#334155']];
const HTTP_OUT = [330, 220];
const HTTP_SERVER = [700, 220];

export const httpScene = {
    label: 'Animation: a browser writes a request, the server finds the file and writes a response, the browser asks again for a picture, and the server then forgets who was asking.',
    width: 860,
    height: 440,
    steps: [
        { title: 'You click a link', text: 'The browser writes a short message, called a request. It says what it wants and which site it wants it from.', seconds: 6.5, follow: [[0, 190], [1.9, 190], [2.6, 350]] },
        { title: 'The request goes to the server', text: 'Servers wait to be asked. They do not contact you first.', seconds: 4.5, follow: [[0, 350], [0.6, 360], [3, 650]] },
        { title: 'The server writes a response', text: 'It finds the page and replies: how it went, what kind of thing it is sending, and then the page itself.', seconds: 7.5, follow: [[0, 650]] },
        { title: 'The browser reads it', text: 'The page mentions a picture, but the picture did not come with it. The browser has to ask again.', seconds: 6.5, follow: [[0, 650], [0.6, 600], [3, 210]] },
        { title: 'A second request for the picture', text: 'One page, two requests. Real pages often need dozens: pictures, styles and scripts.', seconds: 7, follow: [[0, 210], [0.8, 300], [2.4, 620], [4, 620], [6, 210]] },
        { title: 'Then the server forgets you', text: 'Each request stands alone. The server does not remember that you were just here. This is called being stateless, and cookies (Chapter 4) are the fix.', seconds: 7, follow: [[0, 210], [1, 260], [3, 640]] }
    ],
    art: `
        <rect width="860" height="440" fill="#0b1226"/>
        <path d="M 330 220 H 640" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${art.laptop(40, 110, 270, 200, `
            ${browserBar('bakery.example')}
            <g data-k="homePage"><rect y="34" width="254" height="150" fill="#fffbeb"/>
                <text x="14" y="66" font-size="17" font-weight="700" fill="#92400e">Sunrise Bakery</text>
                <rect data-k="aboutLink" x="14" y="84" width="112" height="28" rx="14" fill="#b45309"/>
                <text x="70" y="103" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">About us</text></g>
            <g data-k="aboutPage" opacity="0"><rect y="34" width="254" height="150" fill="#fffbeb"/>
                <text x="14" y="66" font-size="17" font-weight="700" fill="#92400e">Meet the baker</text>
                <rect x="14" y="82" width="92" height="88" fill="#ffffff" stroke="#94a3b8" stroke-dasharray="5 4"/>
                <text data-k="missing" x="60" y="131" text-anchor="middle" font-size="13" fill="#64748b">picture?</text>
                <g data-k="picture" opacity="0"><rect x="14" y="82" width="92" height="88" fill="#fde68a"/><circle cx="60" cy="118" r="17" fill="#f1c9a5"/><path d="M 40 106 Q 40 88 60 88 Q 80 88 80 106 Z" fill="#ffffff" stroke="#cbd5e1"/><path d="M 34 170 Q 34 138 60 138 Q 86 138 86 170 Z" fill="#b45309"/></g>
                <text x="120" y="104" font-size="14" fill="#451a03">Rosa has baked</text><text x="120" y="124" font-size="14" fill="#451a03">since 1998.</text></g>
            <g data-k="cursor" opacity="0"><path d="M 0 0 V 18 L 5 13 L 9 21 L 13 19 L 9 11 H 16 Z" fill="#0f172a" stroke="#ffffff" stroke-width="1.2"/></g>`)}
        <text x="175" y="350" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>
        ${art.rack(640, 130, 110, 5, 'Server')}
        ${[['about.html', 168], ['baker.jpg', 238]].map(([name, y], i) => `
            <g data-k="file${i}"><rect x="768" y="${y - 24}" width="84" height="48" rx="6" fill="#1e293b" stroke="#64748b" stroke-width="2"/><text x="810" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="600" fill="#e2e8f0">${name}</text></g>`).join('')}

        ${paper('req', 206, 66, REQUEST_LINES, '#7c3aed')}
        ${paper('res', 216, 110, RESPONSE_LINES, '#059669')}
        ${art.message('askPic', 'GET /baker.jpg', 140, '#6d28d9')}
        <g data-k="gotPic" opacity="0"><rect x="-34" y="-28" width="68" height="56" rx="5" fill="#fde68a" stroke="#059669" stroke-width="3"/><circle cy="-4" r="10" fill="#f1c9a5"/><path d="M -18 26 Q -18 8 0 8 Q 18 8 18 26 Z" fill="#b45309"/></g>
        ${art.message('again', 'Me again!', 110, '#0369a1')}
        <g data-k="who" opacity="0">
            <path d="M 560 60 H 720 Q 730 60 730 70 V 96 Q 730 106 720 106 H 690 L 684 122 L 668 106 H 560 Q 550 106 550 96 V 70 Q 550 60 560 60 Z" fill="#f8fafc"/>
            <text x="640" y="89" text-anchor="middle" font-size="16" font-weight="700" fill="#0f172a">Have we met?</text>
        </g>`,

    update(c) {
        // Click, then write the request
        c.show('cursor', c.p(0, 0.3, 0.7) * (1 - c.p(0, 2.2, 2.6)));
        c.place('cursor', lerp(200, 84, c.p(0, 0.5, 1.5)), lerp(150, 100, c.p(0, 0.5, 1.5)));
        c.attr('aboutLink', 'fill', c.p(0, 1.6, 1.7) * (1 - c.p(0, 2, 2.1)) > 0.5 ? '#78350f' : '#b45309');
        typeLines(c, 'req', REQUEST_LINES, 0, 2.6, 1.5);
        c.place('req', lerp(lerp(300, 430, c.p(0, 2, 2.6)), HTTP_SERVER[0], c.p(1, 0.4, 3.2)), 220);
        c.show('req', c.p(0, 2, 2.5) * (1 - c.p(1, 3.6, 4.1)));

        // File lights up, then the response is written
        const fetching = c.p(2, 0.2, 0.7) * (1 - c.p(3, 0, 0.5));
        c.attr('file0', 'opacity', lerp(0.55, 1, fetching));
        c.attr('file1', 'opacity', lerp(0.55, 1, c.p(4, 2.4, 2.8) * (1 - c.p(5, 0, 0.5))));
        typeLines(c, 'res', RESPONSE_LINES, 2, 1.6, 1.3);
        c.place('res', lerp(560, 300, c.p(3, 0.5, 2.8)), 220, lerp(1, 0.6, c.p(3, 1.6, 2.8)));
        c.show('res', c.p(2, 1, 1.5) * (1 - c.p(3, 2.8, 3.2)));

        const about = c.p(3, 2.8, 3.2);
        c.show('homePage', 1 - about);
        c.show('aboutPage', about);
        c.show('missing', 0.75 + 0.25 * Math.sin(c.time() * 5));

        // Picture
        c.fly('askPic', 4, 0.5, 2.5, [HTTP_OUT, HTTP_SERVER]);
        c.fly('gotPic', 4, 3.2, 5.6, [HTTP_SERVER, HTTP_OUT, [160, 220]]);
        c.show('picture', c.p(4, 5.5, 5.9));

        // Forgetting
        c.fly('again', 5, 0.8, 3, [HTTP_OUT, HTTP_SERVER]);
        c.show('who', c.p(5, 3.1, 3.5));
    }
};

// =====================================================================
// Chapter 4: the life of a login cookie
// =====================================================================

const C_OUT = [320, 215];
const C_SERVER = [690, 215];
const JAR = [175, 382];

const cookieArt = (k, scale = 1) => `
    <g data-k="${k}" opacity="0"><g transform="scale(${scale})">
        <circle r="20" fill="#d6a24c" stroke="#92400e" stroke-width="2"/>
        <circle cx="-7" cy="-6" r="3" fill="#78350f"/><circle cx="6" cy="-8" r="2.6" fill="#78350f"/><circle cx="8" cy="6" r="3" fill="#78350f"/><circle cx="-5" cy="8" r="2.6" fill="#78350f"/>
        <text y="38" text-anchor="middle" font-size="14" font-weight="700" font-family="${MONO}" fill="#fcd34d">s7k2</text>
    </g></g>`;

export const cookieScene = {
    label: 'Animation: you sign in, the server notes your session and sends a cookie, the browser keeps it and adds it to every later request, until you sign out.',
    width: 840,
    height: 450,
    steps: [
        { title: 'You sign in', text: 'The browser sends your name and password, just this once.', seconds: 5.5, follow: [[0, 190], [2.4, 200], [4.6, 560]] },
        { title: 'The server makes a note', text: 'The password is right. The server picks a random code, writes down who it belongs to, and sends the code back as a cookie.', seconds: 7.5, follow: [[0, 630], [4, 630], [6.4, 300]] },
        { title: 'The browser keeps the cookie', text: 'It goes into the browser\'s cookie jar, with a label saying which site it came from.', seconds: 4.5, follow: [[0, 260], [1.5, 200]] },
        { title: 'Every click carries the cookie', text: 'You open your inbox. The browser adds the cookie by itself. You do nothing.', seconds: 5.5, follow: [[0, 200], [1.4, 220], [4, 580]] },
        { title: 'The server recognizes you', text: 'It looks up the code in its notes, finds Sam, and sends Sam\'s inbox. No password needed.', seconds: 6.5, follow: [[0, 630], [2.4, 630], [4.6, 210]] },
        { title: 'You sign out', text: 'The server crosses out its note. Now the code means nothing, even if someone has a copy of it.', seconds: 7, follow: [[0, 210], [1, 260], [3.2, 630]] }
    ],
    art: `
        <rect width="840" height="450" fill="#0b1226"/>
        <path d="M 320 215 H 630" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${art.laptop(40, 90, 270, 205, `
            ${browserBar('mail.example')}
            <g data-k="loginPage"><rect y="34" width="254" height="155" fill="#ffffff"/>
                <text x="16" y="62" font-size="16" font-weight="700" fill="#0f172a">Sign in</text>
                <rect x="16" y="72" width="222" height="28" rx="6" fill="#f1f5f9" stroke="#94a3b8"/><text data-k="user" x="26" y="91" font-size="14" fill="#0f172a"></text>
                <rect x="16" y="106" width="222" height="28" rx="6" fill="#f1f5f9" stroke="#94a3b8"/><text data-k="pass" x="26" y="126" font-size="16" fill="#0f172a"></text>
                <rect data-k="signBtn" x="16" y="142" width="222" height="30" rx="6" fill="#2563eb"/><text x="127" y="162" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Sign in</text></g>
            <g data-k="welcome" opacity="0"><rect y="34" width="254" height="155" fill="#ffffff"/>
                <text x="16" y="70" font-size="17" font-weight="700" fill="#0f172a">Welcome, Sam!</text>
                <rect data-k="inboxBtn" x="16" y="88" width="110" height="32" rx="16" fill="#2563eb"/><text x="71" y="109" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Open inbox</text></g>
            <g data-k="inbox" opacity="0"><rect y="34" width="254" height="155" fill="#ffffff"/>
                <text x="16" y="64" font-size="16" font-weight="700" fill="#0f172a">Sam's inbox</text>
                <rect x="16" y="76" width="222" height="26" rx="5" fill="#eff6ff"/><text x="26" y="94" font-size="13" fill="#0f172a">Anna: Lunch on Friday?</text>
                <rect x="16" y="108" width="222" height="26" rx="5" fill="#eff6ff"/><text x="26" y="126" font-size="13" fill="#0f172a">Library: Book due soon</text>
                <text x="16" y="164" font-size="14" fill="#1d4ed8" text-decoration="underline">Sign out</text></g>
            <g data-k="signedOut" opacity="0"><rect y="34" width="254" height="155" fill="#ffffff"/><text x="127" y="116" text-anchor="middle" font-size="16" font-weight="700" fill="#0f172a">Signed out</text></g>`)}
        <!-- Cookie jar -->
        <path d="M 128 344 H 222 L 228 436 Q 228 444 218 444 H 132 Q 122 444 122 436 Z" fill="#1e293b" fill-opacity="0.8" stroke="#94a3b8" stroke-width="3"/>
        <rect x="122" y="332" width="106" height="14" rx="5" fill="#b45309"/>
        <text x="236" y="386" font-size="14" font-weight="600" fill="#e2e8f0">Cookie jar</text>
        <text data-k="jarLabel" x="236" y="406" font-size="14" fill="#fcd34d"></text>

        ${art.rack(632, 110, 110, 5, 'Server')}
        <g>
            <rect x="585" y="330" width="235" height="96" rx="8" fill="#fffbeb" stroke="#d97706" stroke-width="2"/>
            <text x="600" y="354" font-size="14" font-weight="700" fill="#78350f">Signed-in visitors</text>
            <g data-k="note" opacity="0"><text x="600" y="386" font-size="15" font-weight="700" font-family="${MONO}" fill="#0f172a">s7k2</text><text x="650" y="386" font-size="15" fill="#0f172a">is Sam</text></g>
            <rect data-k="noteHit" x="592" y="368" width="220" height="26" rx="5" fill="#f59e0b" opacity="0"/>
            <path data-k="strike" d="M 596 381 H 596" stroke="#dc2626" stroke-width="4"/>
        </g>
        ${art.message('login', 'sam + password', 144, '#1d4ed8')}
        <g data-k="reqCookie" opacity="0"><rect x="-76" y="-20" width="152" height="40" rx="9" fill="#0369a1" stroke="#ffffff" stroke-opacity="0.5"/><text x="-64" y="6" font-size="14" font-weight="700" fill="#ffffff">Inbox, please</text><circle cx="52" r="14" fill="#d6a24c" stroke="#92400e" stroke-width="2"/><circle cx="48" cy="-4" r="2.4" fill="#78350f"/><circle cx="57" cy="4" r="2.4" fill="#78350f"/></g>
        ${art.page('inboxPage', '#2563eb')}
        ${art.message('logout', 'Sign out', 90, '#b91c1c')}
        ${cookieArt('cookie')}
        <g data-k="gone" opacity="0"><rect x="500" y="60" width="150" height="44" rx="10" fill="#065f46"/><text x="575" y="88" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">No longer valid</text></g>`,

    update(c) {
        c.type('user', 'sam', c.linear(0, 0.4, 1.1));
        c.type('pass', '••••••••', c.linear(0, 1.2, 2.1));
        c.attr('signBtn', 'fill', c.p(0, 2.2, 2.3) * (1 - c.p(0, 2.6, 2.7)) > 0.5 ? '#1e3a8a' : '#2563eb');
        c.fly('login', 0, 2.6, 5, [C_OUT, C_SERVER]);

        // Note written, cookie sent back and stored
        c.show('note', c.p(1, 0.8, 1.6));
        const travel = c.p(1, 3.8, 6.6);
        const store = c.p(2, 0.3, 1.8);
        c.place('cookie', lerp(lerp(C_SERVER[0], C_OUT[0], travel), JAR[0], store), lerp(lerp(360, C_OUT[1], c.p(1, 2.6, 3.8)), JAR[1], store), lerp(0.4, 1, c.p(1, 2.4, 3)));
        c.show('cookie', c.p(1, 2.4, 2.9) * (1 - c.p(5, 6, 6.6) * 0.65));
        c.text('jarLabel', store >= 1 ? 'from mail.example' : '');
        const welcome = c.p(2, 1.6, 2.2);
        c.show('loginPage', 1 - welcome);

        // Inbox request carries the cookie
        c.attr('inboxBtn', 'fill', c.p(3, 0.5, 0.6) * (1 - c.p(3, 1, 1.1)) > 0.5 ? '#1e3a8a' : '#2563eb');
        c.fly('reqCookie', 3, 1.2, 4.2, [[200, 350], C_OUT, C_SERVER]);
        c.show('noteHit', c.p(4, 0.3, 0.7) * (1 - c.p(4, 1.8, 2.2)) * 0.45);
        c.fly('inboxPage', 4, 2.2, 4.6, [C_SERVER, C_OUT, [180, 200]]);
        const inbox = c.p(4, 4.5, 5);
        const out = c.p(5, 3.6, 4.2);
        c.show('welcome', welcome * (1 - inbox));
        c.show('inbox', inbox * (1 - out));
        c.show('signedOut', out);

        // Sign out crosses the note out
        c.fly('logout', 5, 0.8, 3, [C_OUT, C_SERVER]);
        c.attr('strike', 'd', `M 596 381 H ${lerp(596, 720, c.p(5, 3.2, 4))}`);
        c.show('strike', c.linear(5, 3.2, 3.3));
        c.show('gone', c.p(5, 4.4, 4.9));
    }
};

// =====================================================================
// Chapter 5: Content-Security-Policy
// =====================================================================

const SCRIPT_ROWS = [
    { label: 'menu.js', from: 'from this site', bad: false },
    { label: 'Hidden code', from: 'inside a comment', bad: true },
    { label: 'spy.js', from: 'from evil.example', bad: true }
];

export const cspScene = {
    label: 'Animation: without a policy a browser runs every script on a page, including an attacker\'s. With a content security policy it runs only the allowed one.',
    width: 820,
    height: 420,
    steps: [
        { title: 'A page arrives', text: 'A blog page has its own script. An attacker has also slipped two more into the comments.', seconds: 6, follow: [[0, 560], [1, 560], [3.4, 230]] },
        { title: 'With no policy, everything runs', text: 'The browser cannot tell which scripts the blog meant to include, so it runs all of them.', seconds: 6.5, follow: [[0, 235]] },
        { title: 'Now the blog adds a policy', text: 'This time the page comes with a rule: only run scripts from this site.', seconds: 5.5, follow: [[0, 560], [1.4, 560], [3.6, 250]] },
        { title: 'The browser checks each script', text: 'The blog\'s own script is allowed. The other two break the rule, so the browser refuses to run them.', seconds: 8, follow: [[0, 260]] }
    ],
    art: `
        <rect width="820" height="420" fill="#0b1226"/>
        <path d="M 450 210 H 640" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${art.rack(660, 120, 110, 5, 'Blog server')}
        ${art.laptop(40, 50, 390, 290, `
            <rect width="374" height="34" fill="#e2e8f0"/>
            <circle cx="13" cy="17" r="4" fill="#f87171"/><circle cx="26" cy="17" r="4" fill="#fbbf24"/><circle cx="39" cy="17" r="4" fill="#34d399"/>
            <rect x="52" y="6" width="310" height="22" rx="11" fill="#ffffff" stroke="#94a3b8"/><text x="64" y="22" font-size="14" fill="#0f172a">blog.example</text>
            <g data-k="blog" opacity="0"><rect y="34" width="374" height="240" fill="#ffffff"/>
                <rect data-k="banner" y="34" width="374" height="40" fill="#1e293b"/><text data-k="bannerText" x="14" y="60" font-size="16" font-weight="700" fill="#ffffff"></text>
                ${SCRIPT_ROWS.map((row, i) => `
                    <g data-k="row${i}" opacity="0">
                        <rect data-k="rowBox${i}" x="14" y="${86 + i * 60}" width="346" height="50" rx="8" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="2"/>
                        <text x="28" y="${107 + i * 60}" font-size="15" font-weight="700" fill="#0f172a">${row.label}</text>
                        <text x="28" y="${126 + i * 60}" font-size="13" fill="#475569">${row.from}</text>
                        <text data-k="rowState${i}" x="346" y="${117 + i * 60}" text-anchor="end" font-size="16" font-weight="800"></text>
                    </g>`).join('')}
            </g>`)}
        <text x="235" y="382" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>
        ${art.page('page1', '#1e293b')}${art.page('page2', '#1e293b')}
        <g data-k="rule" opacity="0">
            <rect x="-98" y="-30" width="196" height="60" rx="10" fill="#065f46" stroke="#6ee7b7" stroke-width="2"/>
            <text y="-6" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Policy</text>
            <text y="16" text-anchor="middle" font-size="14" fill="#d1fae5">Only scripts from this site</text>
        </g>`,

    update(c) {
        const server = [715, 210];
        c.fly('page1', 0, 0.5, 2.8, [server, [470, 210], [300, 200]]);
        c.fly('page2', 2, 0.8, 3.2, [server, [470, 210], [300, 200]]);
        const isSecond = c.linear(2, 3, 3.1) >= 1;
        const between = c.p(2, 0, 0.5) * (1 - c.p(2, 3, 3.4));
        c.show('blog', c.p(0, 2.7, 3.1) * (1 - between));
        // The rule travels with the second page and then stays above the laptop
        c.place('rule', lerp(lerp(715, 540, c.p(2, 0.8, 2)), 540, c.p(2, 3, 3.6)), lerp(110, 80, c.p(2, 3, 3.6)));
        c.show('rule', c.p(2, 0.4, 0.8));

        const ranAll = !isSecond && c.linear(1, 4, 4.1) >= 1;
        c.text('bannerText', ranAll ? 'Taken over by a stranger' : 'My Travel Blog');
        c.attr('banner', 'fill', ranAll ? '#b91c1c' : '#1e293b');
        SCRIPT_ROWS.forEach((row, i) => {
            c.show(`row${i}`, c.p(0, 3.2 + i * 0.6, 3.6 + i * 0.6));
            const ran = !isSecond && c.linear(1, 0.6 + i * 1.2, 0.7 + i * 1.2) >= 1;
            const checked = isSecond && c.linear(3, 0.8 + i * 1.8, 0.9 + i * 1.8) >= 1;
            const isBlocked = checked && row.bad;
            c.text(`rowState${i}`, ran ? 'Ran' : checked ? (row.bad ? 'Blocked' : 'Allowed') : '');
            c.attr(`rowState${i}`, 'fill', isBlocked || (ran && row.bad) ? '#b91c1c' : '#047857');
            c.attr(`rowBox${i}`, 'fill', ran && row.bad ? '#fee2e2' : isBlocked ? '#e2e8f0' : ran || checked ? '#dcfce7' : '#f1f5f9');
        });
    }
};

// =====================================================================
// Chapter 5: Strict-Transport-Security
// =====================================================================

const H_OUT = [270, 190];
const H_MID = [430, 190];
const H_BANK = [690, 190];

export const hstsScene = {
    label: 'Animation: without HSTS a browser first tries http and an attacker on the same Wi-Fi gets in between. With HSTS the browser switches to https before sending anything.',
    width: 820,
    height: 430,
    steps: [
        { title: 'You type the bank\'s name', text: 'You did not type https, so an old-style browser tries plain http first. That message is not scrambled.', seconds: 5.5, follow: [[0, 190], [2.4, 200], [4.4, 400]] },
        { title: 'Someone gets in between', text: 'An attacker on the same Wi-Fi answers instead of the bank, and passes your messages along so nothing looks wrong.', seconds: 6.5, follow: [[0, 450], [2.6, 520], [5, 215]] },
        { title: 'They read everything', text: 'You sign in. Your password passes through the attacker\'s hands.', seconds: 5.5, follow: [[0, 250], [1.3, 250], [3.2, 450]] },
        { title: 'The bank leaves an instruction', text: 'Suppose you had visited safely before. The bank sent a header: for the next year, always use https. Your browser wrote it down.', seconds: 7, follow: [[0, 640], [1.2, 640], [4, 230]] },
        { title: 'Next time, the browser knows', text: 'You type the same thing. Before sending anything, the browser changes it to https.', seconds: 5.5, follow: [[0, 190]] },
        { title: 'The attacker sees only noise', text: 'Everything is scrambled from the very first message. This header is called HSTS.', seconds: 6, follow: [[0, 210], [0.9, 300], [2.2, 470], [3.6, 470], [4.6, 210]] }
    ],
    art: `
        <rect width="820" height="430" fill="#0b1226"/>
        <path d="M 262 190 H 640" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        <g data-k="tunnel" opacity="0"><path d="M 262 190 H 640" stroke="#16a34a" stroke-width="46" stroke-opacity="0.22"/><path d="M 262 167 H 640 M 262 213 H 640" stroke="#22c55e" stroke-width="2.5"/></g>
        ${art.laptop(30, 100, 220, 175, `
            <rect width="204" height="34" fill="#e2e8f0"/>
            <rect x="10" y="6" width="184" height="22" rx="11" fill="#ffffff" stroke="#94a3b8"/>
            <text data-k="address" x="22" y="22" font-size="14" fill="#0f172a"></text>
            <g data-k="bankPage" opacity="0"><rect y="34" width="204" height="125" fill="#ffffff"/><rect y="34" width="204" height="30" fill="#1e3a8a"/><text x="12" y="55" font-size="15" font-weight="700" fill="#ffffff">Example Bank</text>
                <rect x="12" y="76" width="180" height="26" rx="5" fill="#f1f5f9" stroke="#94a3b8"/><text data-k="password" x="20" y="95" font-size="16" fill="#0f172a"></text>
                <rect x="12" y="112" width="180" height="28" rx="5" fill="#1d4ed8"/><text x="102" y="131" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Sign in</text></g>`)}
        <text x="140" y="318" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>
        <g data-k="memo" opacity="0"><rect x="30" y="336" width="222" height="62" rx="8" fill="#fef3c7" stroke="#d97706" stroke-width="2"/><text x="44" y="362" font-size="14" font-weight="700" fill="#78350f">Remember</text><text x="44" y="384" font-size="14" fill="#78350f">bank.example: https only</text></g>

        ${art.rack(640, 100, 110, 5, 'bank.example')}
        ${art.hoodedPerson(430, 330, '#7f1d1d', '#1c1917', '#fca5a5', '#991b1b', 'Attacker')}
        <g data-k="reach" opacity="0"><path d="M 430 286 V 214" stroke="#ef4444" stroke-width="5"/><circle cx="430" cy="190" r="22" fill="#7f1d1d" stroke="#ef4444" stroke-width="3"/></g>
        <g data-k="saw" opacity="0" transform="translate(0 32)"><path d="M 480 296 H 640 Q 648 296 648 304 V 334 Q 648 342 640 342 H 492 L 474 350 L 478 334 V 304 Q 478 296 486 296 Z" fill="#f8fafc"/><text data-k="sawText" x="563" y="325" text-anchor="middle" font-size="15" font-weight="700" font-family="${MONO}" fill="#b91c1c"></text></g>

        ${art.message('plain', 'http://bank.example', 170, '#b45309')}
        ${art.message('relay', 'passed along', 120, '#7f1d1d')}
        ${art.message('fake', 'Bank page', 100, '#1e3a8a')}
        ${art.message('pass', 'password: sunflower', 170, '#b45309')}
        <g data-k="order" opacity="0"><rect x="-96" y="-28" width="192" height="56" rx="9" fill="#065f46" stroke="#6ee7b7" stroke-width="2"/><text y="-5" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">Always use https</text><text y="16" text-anchor="middle" font-size="14" fill="#d1fae5">for one year</text></g>
        ${art.message('safe', 'x9#f@!k2Q7', 124, '#166534')}`,

    update(c) {
        // First visit, no HSTS
        const replay = c.linear(4, 0, 0.1) > 0;
        const upgraded = c.linear(4, 3, 3.1) >= 1;
        if (!replay && c.linear(3, 0, 0.1) > 0) c.text('address', 'https://bank.example');
        else if (!replay && c.linear(0, 2, 2.1) >= 1) c.text('address', 'http://bank.example');
        else if (!replay) c.type('address', 'bank.example', c.linear(0, 0.4, 1.8));
        else if (!upgraded) c.type('address', 'bank.example', c.linear(4, 0.5, 2));
        else c.text('address', 'https://bank.example');
        c.attr('address', 'fill', upgraded ? '#15803d' : c.linear(0, 2, 2.1) >= 1 && c.linear(3, 0, 0.1) === 0 ? '#b45309' : '#0f172a');

        c.fly('plain', 0, 2.2, 4.6, [H_OUT, H_MID]);
        c.show('reach', c.p(0, 4.2, 4.8) * (1 - c.p(3, 0, 0.5)));
        c.fly('relay', 1, 0.4, 2.4, [H_MID, H_BANK]);
        c.fly('fake', 1, 3, 5.4, [H_MID, H_OUT, [150, 190]]);
        const unsafePage = c.p(1, 5.3, 5.7) * (1 - c.p(3, 0, 0.5));
        c.type('password', '•••••••••', replay ? 0 : c.linear(2, 0.3, 1.2));
        c.fly('pass', 2, 1.5, 3.5, [H_OUT, H_MID]);

        // Safe earlier visit leaves an instruction
        c.fly('order', 3, 1, 4.2, [H_BANK, H_OUT, [150, 250]]);
        c.show('memo', c.p(3, 4.2, 4.8));

        // Second visit
        c.show('tunnel', Math.max(c.p(3, 0.3, 0.8) * (1 - c.p(4, 0, 0.4)), c.p(5, 0, 0.6)));
        c.fly('safe', 5, 0.8, 3.6, [H_OUT, H_BANK]);
        const safePage = c.p(5, 4, 4.5);
        c.show('bankPage', Math.max(unsafePage, safePage));

        const sawPassword = c.p(2, 3.4, 3.8) * (1 - c.p(3, 0, 0.5));
        const sawNoise = c.p(5, 2, 2.4);
        c.show('saw', Math.max(sawPassword, sawNoise));
        c.text('sawText', sawNoise > 0 ? 'x9#f@!k2Q7' : 'sunflower');
    }
};
