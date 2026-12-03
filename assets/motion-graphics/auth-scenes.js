/**
 * Rich Story Animations for learn-authentication.html
 * Single continuous story: Maya's morning sign-in on Bean Counter Cafe (bean-counter.cafe).
 * Uses shared ScenePlayer characters, laptops, racks, databases, padlocks, and flying packets.
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';

const WIRE = 'stroke="#1e293b" stroke-width="5" fill="none"';

// Tiny screens rendered inside Maya's laptop
const cafeLoginScreen = k => `
    <g data-k="${k}" opacity="0">
        <rect width="224" height="128" rx="4" fill="#ffffff"/>
        <rect width="224" height="28" fill="#78350f"/>
        <text x="12" y="19" font-size="13" font-weight="700" fill="#fef3c7">Bean Counter Cafe</text>
        <text x="16" y="48" font-size="12" font-weight="700" fill="#0f172a">Sign in</text>
        <rect x="16" y="54" width="192" height="22" rx="4" fill="#f1f5f9" stroke="#cbd5e1"/>
        <text x="24" y="69" font-size="11.5" font-family="${MONO}" fill="#0f172a">maya · ••••••••</text>
        <rect x="16" y="86" width="192" height="26" rx="5" fill="#059669"/>
        <text x="112" y="103" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Sign in</text>
    </g>`;

const cafeRewardsScreen = k => `
    <g data-k="${k}" opacity="0">
        <rect width="224" height="128" rx="4" fill="#fffbeb"/>
        <rect width="224" height="28" fill="#059669"/>
        <text x="12" y="19" font-size="13" font-weight="700" fill="#ffffff">Hi Maya!</text>
        <rect x="14" y="42" width="196" height="68" rx="8" fill="#ffffff" stroke="#fde68a" stroke-width="2"/>
        <text x="28" y="67" font-size="13" font-weight="700" fill="#78350f">☕ 420 Espresso Pts</text>
        <text x="28" y="90" font-size="11.5" fill="#475569">Free oat cortado ready</text>
    </g>`;

// =====================================================================
// Section 1: Who Are You? (Password once → Session cookie badge reused)
// =====================================================================
export const authVsAuthzScene = {
    label: 'Animation: Maya sends her username and password once at login. The server checks her in its database, hands back a session card, and Maya reuses that card on later pages.',
    width: 820,
    height: 390,
    steps: [
        { title: 'Maya opens Bean Counter Cafe', text: 'Maya wants to check her coffee rewards, so she types her name and password once.', seconds: 5, follow: [[0, 210], [2.5, 420]] },
        { title: 'The server checks the database', text: 'The login packet flies to the cafe server, which looks Maya up in its customer table. This step is Authentication.', seconds: 5.5, follow: [[0, 620]] },
        { title: 'The server hands back a session badge', text: 'Instead of asking for her password again, the server attaches a temporary session cookie to Maya\'s laptop.', seconds: 5.5, follow: [[0, 520], [2.5, 220]] },
        { title: 'Next click reuses only the badge', text: 'When Maya clicks Rewards, her browser automatically attaches the session card and opens her 420 points.', seconds: 6, follow: [[0, 220], [2.2, 540], [4.2, 220]] }
    ],
    art: `
        <rect width="820" height="390" fill="#0b1226"/>
        <path d="M 358 188 H 505 M 618 188 H 700" ${WIRE}/>
        ${art.person(52, 198, '#ec4899', 'Maya')}
        ${art.laptop(108, 108, 240, 144, cafeLoginScreen('scrLogin') + cafeRewardsScreen('scrRewards'))}
        ${art.rack(505, 96, 114, 5, 'Cafe Server')}
        ${art.database(700, 128, 86, 112, 'Accounts')}

        <g data-k="jar" opacity="0">
            <rect x="118" y="278" width="220" height="36" rx="8" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
            <text x="228" y="301" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#6ee7b7">Cookie: session=vip_94a</text>
        </g>

        ${art.message('loginMsg', 'maya + latte123', 134, '#0284c7')}
        ${art.message('dbAsk', 'Check maya?', 110, '#f59e0b', '#020617')}
        ${art.message('dbYes', 'Match!', 80, '#10b981')}
        ${art.message('cookieBack', 'session=vip_94a', 132, '#059669')}
        ${art.message('nextReq', 'GET /rewards + cookie', 156, '#0284c7')}
        ${art.page('pageBack', '#059669')}`,
    update(c) {
        const loggedIn = c.p(2, 2.2, 3.0);
        c.show('scrLogin', 1 - loggedIn);
        c.show('scrRewards', c.p(3, 3.8, 4.4));

        c.fly('loginMsg', 0, 1.5, 4.5, [[340, 188], [505, 188]]);
        c.fly('dbAsk', 1, 0.5, 2.5, [[615, 188], [700, 188]]);
        c.fly('dbYes', 1, 2.8, 4.6, [[700, 188], [615, 188]]);
        c.fly('cookieBack', 2, 0.6, 3.4, [[505, 188], [290, 188]]);
        c.show('jar', c.p(2, 3.3, 4.1));

        c.fly('nextReq', 3, 0.5, 2.8, [[340, 188], [505, 188]]);
        c.fly('pageBack', 3, 2.9, 5.0, [[505, 188], [340, 188]]);
    }
};

// =====================================================================
// Section 3: Password Hashing (Signing Up -> Storing Only Digest -> Login Compare)
// =====================================================================
export const hashMachineScene = {
    label: 'Animation: Maya signs up with latte123, a one-way grinder turns it into a fixed digest for the database, and future logins re-hash her guess to compare digests.',
    width: 820,
    height: 390,
    steps: [
        { title: 'Maya picks a password at signup', text: 'Bean Counter Cafe never writes "latte123" straight into its database.', seconds: 5, follow: [[0, 200]] },
        { title: 'It goes through a one-way grinder', text: 'The server feeds "latte123" into a hash function. Out comes a fixed fingerprint—and you cannot un-grind it back.', seconds: 6, follow: [[0, 440]] },
        { title: 'Only the fingerprint is stored', text: 'Inside the database vault sits just "maya : 8c5f9e...".', seconds: 4.5, follow: [[0, 660]] },
        { title: 'How next morning login works', text: 'Tomorrow the server runs her new guess through the exact same grinder and checks if both fingerprints match.', seconds: 6.5, follow: [[0, 460], [3, 660]] }
    ],
    art: `
        <rect width="820" height="390" fill="#0b1226"/>
        <path d="M 245 190 H 660" ${WIRE}/>
        ${art.person(52, 200, '#ec4899', 'Maya')}
        <rect x="110" y="148" width="136" height="84" rx="12" fill="#111c33" stroke="#38bdf8" stroke-width="2"/>
        <text x="178" y="182" text-anchor="middle" font-size="13" fill="#94a3b8">Password input</text>
        <text x="178" y="210" text-anchor="middle" font-size="15" font-weight="700" font-family="${MONO}" fill="#fde68a">latte123</text>

        <!-- One-Way Hash Machine -->
        <g transform="translate(335 90)">
            <rect width="170" height="196" rx="16" fill="#1e1b4b" stroke="#818cf8" stroke-width="2.5"/>
            <text x="85" y="34" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">One-Way Hasher</text>
            <polygon points="36,54 134,54 108,118 62,118" fill="#312e81" stroke="#a5b4fc" stroke-width="2"/>
            <text x="85" y="92" text-anchor="middle" font-size="13.5" font-weight="700" font-family="${MONO}" fill="#c7d2fe">SHA-256</text>
            <text data-k="noRev" x="85" y="160" text-anchor="middle" font-size="12.5" font-weight="700" fill="#fb7185" opacity="0">✗ Cannot un-hash</text>
        </g>

        ${art.database(650, 118, 128, 126, 'Accounts Table')}
        <g data-k="dbRow" opacity="0">
            <rect x="626" y="274" width="174" height="44" rx="8" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
            <text x="713" y="301" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#6ee7b7">maya : 8c5f9e...</text>
        </g>

        <g data-k="matchPop" opacity="0">
            <rect x="335" y="310" width="230" height="42" rx="10" fill="#059669"/>
            <text x="450" y="336" text-anchor="middle" font-size="13.5" font-weight="700" fill="#ffffff">hash(guess) == stored ✓</text>
        </g>

        ${art.message('pwIn', 'latte123', 96, '#fbbf24', '#020617')}
        ${art.message('digestOut', '8c5f9e...', 104, '#818cf8')}
        ${art.message('guessIn', 'latte123', 96, '#38bdf8', '#020617')}`,
    update(c) {
        c.fly('pwIn', 0, 1.0, 4.2, [[220, 190], [385, 165]]);
        c.show('noRev', c.p(1, 2.0, 3.0));
        c.fly('digestOut', 1, 2.0, 5.2, [[455, 190], [665, 190]]);
        c.show('dbRow', c.p(2, 0.5, 1.5));
        c.fly('guessIn', 3, 0.4, 3.0, [[220, 190], [390, 190]]);
        c.show('matchPop', c.p(3, 3.6, 4.6));
    }
};

// =====================================================================
// Section 6: Forms vs. JSON Login Bodies (Laptop Form ↔ Mobile JSON)
// =====================================================================
export const formToJsonScene = {
    label: 'Animation: Maya\'s web browser sends an HTML form body, while the cafe phone app sends the exact same two credentials wrapped as a JSON object.',
    width: 820,
    height: 390,
    steps: [
        { title: 'Browser sends an HTML form', text: 'On the desktop website, the form joins username and password with "=" and "&".', seconds: 5, follow: [[0, 220], [3, 560]] },
        { title: 'Phone app sends JSON instead', text: 'On Bean Counter\'s mobile or single-page app, those exact two values travel inside a JSON object.', seconds: 6, follow: [[0, 220], [3, 560]] }
    ],
    art: `
        <rect width="820" height="390" fill="#0b1226"/>
        <path d="M 358 106 H 590 M 358 278 H 590" ${WIRE}/>
        ${art.laptop(72, 42, 232, 134, cafeLoginScreen('lapForm'))}
        <text x="188" y="200" text-anchor="middle" font-size="13.5" font-weight="600" fill="#e2e8f0">Website (Form)</text>

        <rect x="138" y="224" width="100" height="122" rx="14" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
        <rect x="148" y="236" width="80" height="92" rx="6" fill="#0f172a"/>
        <text x="188" y="274" text-anchor="middle" font-size="11.5" font-weight="700" fill="#7dd3fc">Cafe App</text>
        <text x="188" y="298" text-anchor="middle" font-size="11" font-family="${MONO}" fill="#fde68a">{ JSON }</text>

        ${art.rack(590, 96, 130, 5, 'Cafe Server')}
        <g data-k="parsedBox" opacity="0">
            <rect x="546" y="302" width="230" height="58" rx="10" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
            <text x="661" y="328" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#6ee7b7">Both give:</text>
            <text x="661" y="348" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#ffffff">maya / latte123</text>
        </g>

        ${art.message('formPkt', 'username=maya&pass=...', 196, '#0284c7')}
        ${art.message('jsonPkt', '{"user":"maya","pass":...}', 204, '#8b5cf6')}`,
    update(c) {
        c.show('lapForm', 1);
        c.fly('formPkt', 0, 0.8, 4.2, [[320, 106], [590, 136]]);
        c.fly('jsonPkt', 1, 0.8, 4.2, [[270, 278], [590, 224]]);
        c.show('parsedBox', c.p(1, 3.8, 4.8));
    }
};

// =====================================================================
// Section 8: Client IP & X-Forwarded-For (Maya → Front Proxy → Cafe Origin)
// =====================================================================
export const proxyXffScene = {
    label: 'Animation: a front reverse proxy receives Maya\'s connection from 203.0.113.45 and attaches an X-Forwarded-For sticky note before handing it to the cafe server.',
    width: 820,
    height: 390,
    steps: [
        { title: 'Maya connects from coffee-shop Wi-Fi', text: 'Her phone has public address 203.0.113.45. Her request hits the website\'s front proxy server first.', seconds: 5, follow: [[0, 220]] },
        { title: 'Why the origin needs help', text: 'Because the backend only talks directly to the proxy (10.0.0.5), the backend would otherwise think every visitor lives at 10.0.0.5!', seconds: 5.5, follow: [[0, 440]] },
        { title: 'Proxy clips X-Forwarded-For onto the message', text: 'So the front proxy adds "X-Forwarded-For: 203.0.113.45" so the cafe server logs Maya\'s real address.', seconds: 6, follow: [[0, 620]] }
    ],
    art: `
        <rect width="820" height="390" fill="#0b1226"/>
        <path d="M 210 184 H 660" ${WIRE}/>
        ${art.person(64, 194, '#ec4899', 'Maya')}
        <text x="64" y="264" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#67e8f9">203.0.113.45</text>

        <g transform="translate(340 100)">
            <rect width="150" height="168" rx="14" fill="#1e293b" stroke="#fbbf24" stroke-width="2.5"/>
            <text x="75" y="34" text-anchor="middle" font-size="15" font-weight="700" fill="#fde68a">Front Proxy</text>
            <text x="75" y="58" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#94a3b8">IP: 10.0.0.5</text>
            <text data-k="clipNote" x="75" y="114" text-anchor="middle" font-size="12.5" font-weight="700" fill="#34d399" opacity="0">+ Adds XFF Header</text>
        </g>

        ${art.rack(630, 96, 126, 5, 'Cafe Origin')}
        <g data-k="originTag" opacity="0">
            <rect x="576" y="296" width="218" height="44" rx="10" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
            <text x="685" y="323" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#6ee7b7">Real visitor: 203.0.113.45</text>
        </g>

        ${art.message('rawReq', 'GET /login', 100, '#0284c7')}
        ${art.message('taggedReq', 'XFF: 203.0.113.45', 162, '#059669')}`,
    update(c) {
        c.fly('rawReq', 0, 1.0, 4.2, [[130, 184], [340, 184]]);
        c.show('clipNote', c.p(2, 0.2, 1.0));
        c.fly('taggedReq', 2, 0.8, 4.4, [[490, 184], [630, 184]]);
        c.show('originTag', c.p(2, 4.4, 5.2));
    }
};

// =====================================================================
// Section 10: Remember-Me Cookies (Monday Save → Browser Closes → Tuesday Return)
// =====================================================================
export const rememberMeScene = {
    label: 'Animation: Maya ticks Keep me logged in on Monday, closes her browser overnight (clearing the short session cookie), and returns on Tuesday still signed in via her persistent stay-logged-in token.',
    width: 820,
    height: 390,
    steps: [
        { title: 'Monday: Maya checks "Stay logged in"', text: 'Bean Counter Cafe gives her two badges: a short session cookie AND a persistent stay-logged-in card.', seconds: 5, follow: [[0, 230]] },
        { title: 'Maya quits her browser overnight', text: 'Short session cookies disappear when the browser closes, yet the opaque stay-logged-in token stays saved.', seconds: 5.5, follow: [[0, 430]] },
        { title: 'Tuesday: Auto-signed straight back in', text: 'Reopening bean-counter.cafe sends the saved stay-logged-in card automatically—no password typed!', seconds: 5.5, follow: [[0, 620]] }
    ],
    art: `
        <rect width="820" height="390" fill="#0b1226"/>
        <path d="M 358 184 H 590" ${WIRE}/>
        ${art.person(52, 194, '#ec4899', 'Maya')}
        ${art.laptop(108, 96, 236, 142, cafeLoginScreen('monScreen') + cafeRewardsScreen('tueScreen'))}

        <!-- Cookie Jar under Laptop -->
        <rect x="108" y="256" width="236" height="86" rx="10" fill="#0f172a" stroke="#334155" stroke-width="2"/>
        <text x="226" y="278" text-anchor="middle" font-size="12" font-weight="700" fill="#94a3b8">Browser Cookie Jar</text>
        <rect data-k="shortBox" x="122" y="290" width="96" height="36" rx="6" fill="#0284c7" opacity="0"/>
        <text data-k="shortTxt" x="170" y="313" text-anchor="middle" font-size="11" font-weight="700" font-family="${MONO}" fill="#ffffff" opacity="0">session</text>
        <rect data-k="vipBox" x="228" y="290" width="104" height="36" rx="6" fill="#b45309" stroke="#fbbf24" opacity="0"/>
        <text data-k="vipTxt" x="280" y="313" text-anchor="middle" font-size="10.5" font-weight="700" font-family="${MONO}" fill="#fef3c7" opacity="0">stay-logged-in</text>

        <rect x="404" y="66" width="134" height="44" rx="10" fill="#1e293b" stroke="#475569"/>
        <text data-k="dayLbl" x="471" y="94" text-anchor="middle" font-size="14" font-weight="700" fill="#fde68a">Monday</text>

        ${art.rack(590, 96, 126, 5, 'Cafe Server')}
        ${art.message('vipBack', 'VIP Token (30d)', 142, '#b45309')}
        ${art.message('vipSent', 'stay-logged-in', 136, '#059669')}`,
    update(c) {
        const isTuesday = c.p(2, 0.2, 0.8);
        const overnight = c.p(1, 0.5, 1.5);
        c.show('monScreen', 1 - c.p(2, 2.2, 2.8));
        c.show('tueScreen', c.p(2, 3.0, 3.8));

        c.fly('vipBack', 0, 1.0, 4.0, [[590, 184], [344, 184]]);
        c.show('shortBox', c.p(0, 3.5, 4.2) * (1 - overnight));
        c.show('shortTxt', c.p(0, 3.5, 4.2) * (1 - overnight));
        c.show('vipBox', c.p(0, 3.8, 4.5));
        c.show('vipTxt', c.p(0, 3.8, 4.5));

        c.text('dayLbl', isTuesday > 0.5 ? 'Tuesday' : overnight > 0.5 ? 'Browser Closed' : 'Monday');
        c.fly('vipSent', 2, 0.8, 3.0, [[344, 184], [590, 184]]);
    }
};

// =====================================================================
// Section 3 (Core Learn): Reading What the Server Sends Back
// =====================================================================
export const replySignalsScene = {
    label: 'Animation: comparing Maya\'s normal sign-in reply (302 Found) with a wrong-password reply (200 OK) across all four HTTP signals: status, wording, byte size, and elapsed milliseconds.',
    width: 820,
    height: 390,
    steps: [
        { title: 'Maya submits a matching password', text: 'When Maya types latte123, the cafe server verifies her digest cleanly and sends back a 302 redirect forward to /my-account.', seconds: 5, follow: [[0, 220], [2.2, 580]] },
        { title: 'Maya mistypes her password', text: 'On a normal typo (mocha999), the server stays on the login screen with status 200 OK and a polite notice.', seconds: 5.5, follow: [[0, 220], [2.2, 580]] },
        { title: 'Four signals tell the whole story', text: 'Even without looking at screen colors, status code, exact body wording, total byte count, and response time show what happened inside the server.', seconds: 6, follow: [[0, 620]] }
    ],
    art: `
        <rect width="820" height="390" fill="#0b1226"/>
        <path d="M 278 140 H 474 M 278 272 H 474" ${WIRE}/>
        ${art.person(52, 188, '#ec4899', 'Maya')}
        ${art.rack(162, 108, 114, 5, 'Cafe Server')}

        <!-- Top Meter: Right Password -->
        <rect x="474" y="42" width="318" height="148" rx="14" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
        <text x="494" y="72" font-size="14" font-weight="700" fill="#a7f3d0">Reply A · Password Matches</text>
        <text data-k="okSt" x="494" y="104" font-size="13.5" font-weight="700" font-family="${MONO}" fill="#ffffff" opacity="0">Status: 302 Found → /my-account</text>
        <text data-k="okMet" x="494" y="134" font-size="12.5" font-family="${MONO}" fill="#6ee7b7" opacity="0">Body: Redirect   Size: 312 B   Time: 44 ms</text>
        <text data-k="okSub" x="494" y="164" font-size="12" fill="#d1fae5" opacity="0">✓ Browser enters loyalty dashboard</text>

        <!-- Bottom Meter: Wrong Password -->
        <rect x="474" y="208" width="318" height="148" rx="14" fill="#1e293b" stroke="#fbbf24" stroke-width="2"/>
        <text x="494" y="238" font-size="14" font-weight="700" fill="#fde68a">Reply B · Wrong Password</text>
        <text data-k="failSt" x="494" y="270" font-size="13.5" font-weight="700" font-family="${MONO}" fill="#ffffff" opacity="0">Status: 200 OK (Stays on /login)</text>
        <text data-k="failMet" x="494" y="300" font-size="12.5" font-family="${MONO}" fill="#fda4af" opacity="0">Size: 1,420 B   Time: 38 ms</text>
        <text data-k="failSub" x="494" y="330" font-size="12" fill="#e2e8f0" opacity="0">"Login did not succeed."</text>

        ${art.message('okRes', '302 Found · 312 B', 136, '#059669')}
        ${art.message('failRes', '200 OK · 1,420 B', 136, '#d97706', '#020617')}`,
    update(c) {
        c.fly('okRes', 0, 0.7, 3.2, [[278, 140], [474, 116]]);
        c.show('okSt', c.p(0, 2.2, 3.0));
        c.show('okMet', c.p(0, 2.8, 3.6));
        c.show('okSub', c.p(0, 3.4, 4.2));

        c.fly('failRes', 1, 0.7, 3.2, [[278, 272], [474, 282]]);
        c.show('failSt', c.p(1, 2.2, 3.0));
        c.show('failMet', c.p(1, 2.8, 3.6));
        c.show('failSub', c.p(1, 3.4, 4.2));

        c.show('okMet', Math.max(c.p(0, 2.8, 3.6), c.p(2, 0.2, 0.8)));
        c.show('failMet', Math.max(c.p(1, 2.8, 3.6), c.p(2, 0.2, 0.8)));
    }
};

// =====================================================================
// Rich Shared Browser & Paper Helpers (matching http-scenes.js craft)
// =====================================================================
const chromeBar = address => `
    <rect width="100%" height="30" fill="#e2e8f0"/>
    <circle cx="12" cy="15" r="3.8" fill="#f87171"/>
    <circle cx="24" cy="15" r="3.8" fill="#fbbf24"/>
    <circle cx="36" cy="15" r="3.8" fill="#34d399"/>
    <rect x="48" y="5" width="206" height="20" rx="10" fill="#ffffff" stroke="#94a3b8"/>
    <text x="60" y="19" font-size="11.5" font-weight="600" font-family="${MONO}" fill="#0f172a">${address}</text>`;

const typedPaper = (k, w, h, lines, accent) => `
    <g data-k="${k}" opacity="0">
        <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="7" fill="#f8fafc" stroke="${accent}" stroke-width="3"/>
        ${lines.map(([txt, col], i) => `<text data-k="${k}Line${i}" x="${-w / 2 + 12}" y="${-h / 2 + 24 + i * 20}" font-size="12.5" font-weight="700" font-family="${MONO}" fill="${col}" xml:space="preserve">${txt}</text>`).join('')}
    </g>`;

const runTypedLines = (c, k, lines, step, from, perLine) => {
    lines.forEach(([txt], i) => c.type(`${k}Line${i}`, txt, c.linear(step, from + i * perLine, from + (i + 0.85) * perLine)));
};

const cursorSvg = k => `<g data-k="${k}" opacity="0"><path d="M 0 0 V 18 L 5 13 L 9 21 L 13 19 L 9 11 H 16 Z" fill="#0f172a" stroke="#ffffff" stroke-width="1.3"/></g>`;

const INTRO_REQ = [['POST /login', '#6d28d9'], ['user=maya & pw', '#0f172a']];

// =====================================================================
// Learn Sec 1: What is Authentication? (Club Wristband + Real-Time Login Flow)
// =====================================================================
export const authIntroScene = {
    label: 'Animation: Maya types her login once, the check-in desk verifies her in the member list, snaps back a stamped session wristband, and her later rewards click carries only that wristband.',
    width: 840,
    height: 440,
    steps: [
        { title: '1. Maya signs in once at the login screen', text: 'Maya types "maya" and her password into bean-counter.cafe and clicks Sign in—her browser writes a POST /login message.', seconds: 6, follow: [[0, 200], [2.8, 360]] },
        { title: '2. The check-in desk checks her identity', text: 'The server looks up Maya inside its member table (like an ID check at a club door) and prepares a stamped wrist badge.', seconds: 5.5, follow: [[0, 620], [3.5, 420]] },
        { title: '3. Browser keeps the stamped session badge', text: 'Just like a club wristband snapped on at check-in, the session badge sits safely in her browser tray as her Welcome screen opens.', seconds: 5, follow: [[0, 260], [2.0, 190]] },
        { title: '4. Later visits just flash the badge', text: 'When Maya clicks Loyalty Menu, her browser carries that wrist badge automatically—proving who she is without retyping any password.', seconds: 6, follow: [[0, 200], [2.2, 540], [4.5, 200]] }
    ],
    art: `
        <rect width="840" height="440" fill="#0b1226"/>
        <path d="M 320 202 H 618" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>

        ${art.laptop(36, 92, 272, 208, `
            ${chromeBar('bean-counter.cafe/login')}
            <g data-k="loginForm">
                <rect y="30" width="256" height="162" fill="#fffbeb"/>
                <text x="16" y="54" font-size="14" font-weight="800" fill="#78350f">Bean Counter Sign In</text>
                <rect x="16" y="64" width="224" height="26" rx="5" fill="#ffffff" stroke="#cbd5e1"/>
                <text data-k="inUser" x="24" y="82" font-size="13" font-family="${MONO}" fill="#0f172a"></text>
                <rect x="16" y="96" width="224" height="26" rx="5" fill="#ffffff" stroke="#cbd5e1"/>
                <text data-k="inPass" x="24" y="115" font-size="14" font-family="${MONO}" fill="#0f172a"></text>
                <rect data-k="signBtn" x="16" y="132" width="224" height="30" rx="6" fill="#059669"/>
                <text x="128" y="152" text-anchor="middle" font-size="13" font-weight="700" fill="#ffffff">Sign in</text>
            </g>
            <g data-k="welcomeScreen" opacity="0">
                <rect y="30" width="256" height="162" fill="#fffbeb"/>
                <rect y="30" width="256" height="32" fill="#059669"/>
                <text x="16" y="51" font-size="13" font-weight="700" fill="#ffffff">✓ Signed in as Maya</text>
                <text x="16" y="84" font-size="14" font-weight="700" fill="#78350f">☕ 420 Espresso Pts</text>
                <rect data-k="menuBtn" x="16" y="102" width="134" height="30" rx="15" fill="#0284c7"/>
                <text x="83" y="122" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">Open Loyalty Menu</text>
            </g>
            <g data-k="menuScreen" opacity="0">
                <rect y="30" width="256" height="162" fill="#ecfdf5"/>
                <text x="16" y="62" font-size="14" font-weight="800" fill="#065f46">Maya\'s Saved Drinks</text>
                <rect x="16" y="76" width="224" height="28" rx="6" fill="#ffffff" stroke="#a7f3d0"/><text x="26" y="95" font-size="12.5" fill="#0f172a">☕ Oat Cortado (Free Ready)</text>
                <rect x="16" y="112" width="224" height="28" rx="6" fill="#ffffff" stroke="#a7f3d0"/><text x="26" y="131" font-size="12.5" fill="#0f172a">🥐 Almond Croissant · 2 pts</text>
            </g>
            ${cursorSvg('cur1')}
        `)}

        <!-- Session Badge Tray beneath Laptop -->
        <rect x="74" y="334" width="196" height="62" rx="12" fill="#0f172a" stroke="#334155" stroke-width="2"/>
        <text x="172" y="355" text-anchor="middle" font-size="11.5" font-weight="700" fill="#94a3b8">Browser Session Tray</text>
        <text data-k="trayTxt" x="172" y="379" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#64748b">(empty)</text>

        ${art.rack(606, 114, 114, 5, 'Check-In Server')}
        <g>
            <rect x="576" y="328" width="232" height="84" rx="10" fill="#fffbeb" stroke="#d97706" stroke-width="2"/>
            <text x="592" y="352" font-size="13" font-weight="700" fill="#78350f">Member Check-In Ledger</text>
            <rect data-k="dbHighlight" x="584" y="364" width="214" height="32" rx="6" fill="#fde68a" opacity="0"/>
            <text x="594" y="385" font-size="13" font-weight="700" font-family="${MONO}" fill="#0f172a">maya  ↔  badge: s8m2 ✓</text>
        </g>

        ${typedPaper('reqPaper', 176, 62, INTRO_REQ, '#7c3aed')}
        <g data-k="wristBadge" opacity="0">
            <rect x="-66" y="-20" width="132" height="40" rx="20" fill="#059669" stroke="#a7f3d0" stroke-width="2.5"/>
            <circle cx="-46" r="5" fill="#fef3c7"/>
            <text x="8" y="5" text-anchor="middle" font-size="12.5" font-weight="800" font-family="${MONO}" fill="#ffffff">PASS: s8m2</text>
        </g>
        <g data-k="flashPass" opacity="0">
            <rect x="-74" y="-20" width="148" height="40" rx="10" fill="#0284c7" stroke="#bae6fd" stroke-width="2"/>
            <text x="-14" y="5" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">Menu +</text>
            <rect x="20" y="-12" width="46" height="24" rx="12" fill="#059669" stroke="#a7f3d0"/>
            <text x="43" y="4" text-anchor="middle" font-size="10.5" font-weight="800" font-family="${MONO}" fill="#ffffff">s8m2</text>
        </g>
        ${art.page('menuPage', '#059669')}`,
    update(c) {
        // Step 0: Maya types user + password, clicks Sign in, POST flies out
        const inStep3 = c.linear(3, 0, 0.05) > 0;
        c.show('cur1', c.p(0, 0.2, 0.5) * (1 - c.p(0, 2.5, 2.9)) + c.p(3, 0.2, 0.5) * (1 - c.p(3, 1.3, 1.6)));
        c.place('cur1',
            inStep3 ? lerp(180, 92, c.p(3, 0.3, 0.9)) : lerp(210, 128, c.p(0, 1.8, 2.3)),
            inStep3 ? lerp(165, 118, c.p(3, 0.3, 0.9)) : lerp(74, 148, c.p(0, 1.8, 2.3))
        );
        c.type('inUser', 'maya', c.linear(0, 0.4, 1.1));
        c.type('inPass', '••••••••', c.linear(0, 1.2, 1.9));
        c.attr('signBtn', 'fill', c.p(0, 2.3, 2.4) * (1 - c.p(0, 2.7, 2.8)) > 0.5 ? '#065f46' : '#059669');
        runTypedLines(c, 'reqPaper', INTRO_REQ, 0, 2.7, 1.1);
        c.place('reqPaper', lerp(lerp(310, 440, c.p(0, 2.8, 3.6)), 620, c.p(1, 0.2, 2.0)), 202);
        c.show('reqPaper', c.p(0, 2.7, 3.1) * (1 - c.p(1, 1.8, 2.2)));

        // Step 1-2: DB lookup + wrist badge issued -> saved in tray
        c.show('dbHighlight', c.p(1, 1.8, 2.4) * (1 - c.p(2, 1.0, 1.5)));
        const badgeTravel = c.p(1, 3.0, 5.2);
        const dropTray = c.p(2, 0.4, 1.8);
        c.place('wristBadge', lerp(lerp(620, 320, badgeTravel), 172, dropTray), lerp(202, 372, dropTray), lerp(0.5, 1, c.p(1, 2.8, 3.3)));
        c.show('wristBadge', c.p(1, 2.8, 3.2) * (1 - c.p(2, 1.7, 2.1)));
        c.text('trayTxt', c.p(2, 1.6, 1.9) > 0.5 ? 'PASS: s8m2 ✓' : '(empty)');

        const welcome = c.p(2, 1.6, 2.2);
        const menu = c.p(3, 4.4, 4.9);
        c.show('loginForm', 1 - welcome);
        c.show('welcomeScreen', welcome * (1 - menu));
        c.show('menuScreen', menu);

        // Step 3: Later click carries badge automatically
        c.attr('menuBtn', 'fill', c.p(3, 0.9, 1.0) * (1 - c.p(3, 1.3, 1.4)) > 0.5 ? '#0369a1' : '#0284c7');
        c.fly('flashPass', 3, 1.5, 3.5, [[172, 334], [320, 202], [606, 202]]);
        c.fly('menuPage', 3, 3.5, 4.7, [[606, 202], [320, 202], [180, 202]]);
    }
};

// =====================================================================
// Learn Sec 2: Same Real-Time Window Across All 3 Auth Factor Types
// =====================================================================
const sharedFactorArt = (modeScreen, accent, pktLabel, vaultLine, factorType) => `
    <rect width="840" height="410" fill="#0b1226"/>
    <path d="M 326 196 H 616" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>

    ${art.person(42, 336, '#ec4899', 'Maya')}
    ${art.laptop(42, 84, 278, 212, `
        ${chromeBar('bean-counter.cafe/verify')}
        <g data-k="facInput">
            <rect y="30" width="262" height="166" fill="#fffbeb"/>
            ${modeScreen}
        </g>
        <g data-k="facDone" opacity="0">
            <rect y="30" width="262" height="166" fill="#ecfdf5"/>
            <rect y="30" width="262" height="34" fill="#059669"/>
            <text x="16" y="52" font-size="13" font-weight="700" fill="#ffffff">✓ Identity Confirmed: Maya</text>
            <text x="16" y="90" font-size="14" font-weight="800" fill="#065f46">☕ Welcome back!</text>
            <text x="16" y="116" font-size="12.5" fill="#047857">${factorType} check passed.</text>
            <rect x="16" y="132" width="160" height="28" rx="14" fill="#10b981"/>
            <text x="96" y="151" text-anchor="middle" font-size="12" font-weight="700" fill="#020617">420 Pts Unlocked</text>
        </g>
        ${cursorSvg('fCur')}
    `)}

    ${art.rack(600, 102, 118, 5, 'Cafe Server')}
    <g>
        <rect x="572" y="314" width="238" height="74" rx="10" fill="#0f172a" stroke="${accent}" stroke-width="2"/>
        <text x="590" y="338" font-size="12.5" font-weight="700" fill="#94a3b8">${factorType} Record</text>
        <rect data-k="vLit" x="582" y="348" width="218" height="28" rx="6" fill="#064e3b" opacity="0"/>
        <text x="592" y="367" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#e2e8f0">${vaultLine}</text>
    </g>

    ${art.message('fPkt', pktLabel, 152, accent, accent === '#f59e0b' ? '#020617' : '#ffffff')}
    ${art.page('fPage', '#059669')}
`;

export const authFactorKnowledgeScene = {
    label: 'Knowledge factor: Maya types her password and secret security answer inside Bean Counter Cafe, the browser sends her secret, and the server unlocks her account.',
    width: 840,
    height: 410,
    steps: [
        { title: '1. Enter "Something You Know"', text: 'Maya types her secret password and favorite roast answer—secrets held inside her memory.', seconds: 5, follow: [[0, 190]] },
        { title: '2. Server checks her knowledge secret', text: 'The login message travels cleanly to the cafe server, which compares her hash and security answer.', seconds: 4.5, follow: [[0, 480], [2.2, 660]] },
        { title: '3. Account opens for Maya', text: 'Knowledge confirmed! The server returns Maya\'s signed-in dashboard inside the same window.', seconds: 4, follow: [[0, 220]] }
    ],
    art: sharedFactorArt(`
        <text x="16" y="54" font-size="13.5" font-weight="800" fill="#78350f">Something You Know</text>
        <rect x="16" y="64" width="228" height="24" rx="5" fill="#ffffff" stroke="#cbd5e1"/><text data-k="kPw" x="24" y="81" font-size="13" font-family="${MONO}" fill="#0f172a"></text>
        <text x="16" y="105" font-size="11.5" font-weight="600" fill="#475569">Security Q: First cafe drink?</text>
        <rect x="16" y="112" width="228" height="24" rx="5" fill="#ffffff" stroke="#cbd5e1"/><text data-k="kAns" x="24" y="129" font-size="12.5" font-family="${MONO}" fill="#0f172a"></text>
        <rect data-k="kBtn" x="16" y="144" width="228" height="28" rx="6" fill="#0284c7"/>
        <text x="130" y="162" text-anchor="middle" font-size="12.5" font-weight="700" fill="#ffffff">Verify Password</text>
    `, '#0284c7', 'maya + secret answer', 'digest: matched ✓', 'Knowledge Factor'),
    update(c) {
        c.show('fCur', c.p(0, 0.2, 0.5) * (1 - c.p(0, 3.6, 4.0)));
        c.place('fCur', lerp(190, 130, c.p(0, 2.8, 3.3)), lerp(80, 158, c.p(0, 2.8, 3.3)));
        c.type('kPw', '••••••••••', c.linear(0, 0.5, 1.5));
        c.type('kAns', 'oat_cortado', c.linear(0, 1.7, 2.7));
        c.attr('kBtn', 'fill', c.p(0, 3.3, 3.4) * (1 - c.p(0, 3.7, 3.8)) > 0.5 ? '#0369a1' : '#0284c7');
        c.fly('fPkt', 1, 0.2, 2.4, [[320, 196], [600, 196]]);
        c.show('vLit', c.p(1, 2.4, 3.2) + c.p(2, 0, 2));
        c.fly('fPage', 2, 0.2, 1.6, [[600, 196], [320, 196]]);
        const done = c.p(2, 1.6, 2.1);
        c.show('facInput', 1 - done);
        c.show('facDone', done);
    }
};

export const authFactorPossessionScene = {
    label: 'Possession factor: Maya requests a one-time code on her phone, the cafe server pushes 482910 to her handheld device, and Maya enters it into the same window.',
    width: 840,
    height: 410,
    steps: [
        { title: '1. Trigger code on Maya\'s physical device', text: 'Maya clicks Send Device Code. Bean Counter Cafe pushes a fresh one-time number down to Maya\'s physical phone.', seconds: 5.5, follow: [[0, 280]] },
        { title: '2. Maya types the code from her phone', text: 'Reading 482910 off her phone screen proves she physically holds the registered device.', seconds: 5, follow: [[0, 220], [3, 520]] },
        { title: '3. Possession verified!', text: 'The server matches her hardware proof cleanly and unlocks the same welcome screen.', seconds: 4, follow: [[0, 220]] }
    ],
    art: sharedFactorArt(`
        <text x="16" y="54" font-size="13.5" font-weight="800" fill="#78350f">Something You Have</text>
        <rect data-k="askBtn" x="16" y="64" width="228" height="28" rx="6" fill="#d97706"/>
        <text x="130" y="83" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">📱 Send Code To My Phone</text>
        <text x="16" y="111" font-size="11.5" font-weight="600" fill="#475569">Enter 6-digit phone / USB code:</text>
        <rect x="16" y="118" width="136" height="28" rx="5" fill="#ffffff" stroke="#cbd5e1"/><text data-k="pOtp" x="26" y="137" font-size="14" font-weight="700" font-family="${MONO}" fill="#0f172a"></text>
        <rect data-k="subBtn" x="158" y="118" width="86" height="28" rx="6" fill="#059669"/>
        <text x="201" y="136" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Confirm</text>
    `, '#f59e0b', 'device code: 482910', 'phone token: ok ✓', 'Possession Factor') + `
    <!-- Maya's Physical Phone & SMS Burst -->
    <g transform="translate(384 228)">
        <rect width="128" height="158" rx="18" fill="#0f172a" stroke="#f59e0b" stroke-width="2.5"/>
        <rect x="10" y="18" width="108" height="122" rx="8" fill="#020617"/>
        <text x="64" y="38" text-anchor="middle" font-size="11" font-weight="700" fill="#fde68a">Maya\'s Phone</text>
        <g data-k="smsPop" opacity="0">
            <rect x="16" y="50" width="96" height="68" rx="8" fill="#451a03" stroke="#fbbf24"/>
            <text x="64" y="70" text-anchor="middle" font-size="10" fill="#fde68a">SMS One-Time Code</text>
            <text x="64" y="96" text-anchor="middle" font-size="17" font-weight="800" font-family="${MONO}" fill="#ffffff">482910</text>
        </g>
    </g>
    ${art.message('pushSms', 'SMS → 482910', 118, '#f59e0b', '#020617')}`,
    update(c) {
        c.show('fCur', c.p(0, 0.2, 0.5) * (1 - c.p(1, 3.8, 4.2)));
        c.place('fCur', lerp(130, 200, c.p(1, 2.2, 2.8)), lerp(78, 132, c.p(1, 2.2, 2.8)));
        c.attr('askBtn', 'fill', c.p(0, 0.8, 0.9) * (1 - c.p(0, 1.3, 1.4)) > 0.5 ? '#b45309' : '#d97706');
        c.fly('pushSms', 0, 1.5, 4.2, [[600, 196], [448, 270]]);
        c.show('smsPop', c.p(0, 4.0, 4.8) + c.p(1, 0, 5) + c.p(2, 0, 4));
        c.type('pOtp', '482910', c.linear(1, 0.4, 2.0));
        c.attr('subBtn', 'fill', c.p(1, 2.9, 3.0) * (1 - c.p(1, 3.3, 3.4)) > 0.5 ? '#065f46' : '#059669');
        c.fly('fPkt', 1, 3.2, 4.8, [[320, 196], [600, 196]]);
        c.show('vLit', c.p(1, 4.5, 5.0) + c.p(2, 0, 4));
        c.fly('fPage', 2, 0.2, 1.6, [[600, 196], [320, 196]]);
        const done = c.p(2, 1.6, 2.1);
        c.show('facInput', 1 - done);
        c.show('facDone', done);
    }
};

export const authFactorInherenceScene = {
    label: 'Inherence factor: Maya places her thumb on the scanner inside the same Bean Counter Cafe window, an animated laser sweeps across her print, and her biometric confirmation unlocks her account.',
    width: 840,
    height: 410,
    steps: [
        { title: '1. Touch biometric / cadence sensor', text: 'Maya clicks Scan Fingerprint inside the exact same window—the scanner laser sweeps across her unique ridges.', seconds: 5.5, follow: [[0, 200]] },
        { title: '2. Biometric signature verified', text: 'Matching her fingerprint geometry (or behavioral typing pattern) proves it is physically Maya.', seconds: 4.5, follow: [[0, 540]] },
        { title: '3. Inherence check unlocks the cafe', text: 'Same cafe story, zero typed passwords—only what Maya uniquely IS unlocks her 420 Espresso Pts.', seconds: 4, follow: [[0, 220]] }
    ],
    art: sharedFactorArt(`
        <text x="16" y="54" font-size="13.5" font-weight="800" fill="#4c1d95">Something You Are or Do</text>
        <rect x="16" y="64" width="228" height="72" rx="10" fill="#f5f3ff" stroke="#8b5cf6" stroke-width="2"/>
        <g transform="translate(56 100)">
            <circle r="24" fill="#ede9fe" stroke="#7c3aed" stroke-width="2"/>
            <path data-k="ridge" d="M -11 4 Q 0 -18 11 4 M -7 9 Q 0 -9 7 9 M -3 14 Q 0 1 3 14" stroke="#6d28d9" stroke-width="2.2" fill="none"/>
            <line data-k="laser" x1="-22" y1="-16" x2="22" y2="-16" stroke="#10b981" stroke-width="3" opacity="0"/>
        </g>
        <text data-k="scanTxt" x="96" y="94" font-size="12" font-weight="700" fill="#4c1d95">Ready to scan print...</text>
        <text x="96" y="114" font-size="11" fill="#6b7280">Face / Finger / Rhythm</text>
        <rect data-k="scanBtn" x="16" y="144" width="228" height="28" rx="6" fill="#7c3aed"/>
        <text x="130" y="162" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">🖐️ Touch Biometric Sensor</text>
    `, '#8b5cf6', 'biometric template', 'print cadence: ok ✓', 'Inherence Factor'),
    update(c) {
        c.show('fCur', c.p(0, 0.2, 0.5) * (1 - c.p(0, 1.8, 2.2)));
        c.place('fCur', lerp(190, 130, c.p(0, 0.4, 1.0)), lerp(100, 158, c.p(0, 0.4, 1.0)));
        c.attr('scanBtn', 'fill', c.p(0, 1.1, 1.2) * (1 - c.p(0, 1.5, 1.6)) > 0.5 ? '#5b21b6' : '#7c3aed');
        const scan = c.p(0, 1.6, 4.6);
        c.show('laser', scan > 0 && scan < 1 ? 1 : 0);
        c.attr('laser', 'y1', lerp(-16, 16, scan));
        c.attr('laser', 'y2', lerp(-16, 16, scan));
        c.attr('ridge', 'stroke', scan > 0.7 ? '#059669' : '#6d28d9');
        c.text('scanTxt', scan > 0.8 ? 'Scan 100% Matched!' : scan > 0.1 ? 'Scanning ridges...' : 'Ready to scan print...');
        c.fly('fPkt', 1, 0.2, 2.4, [[320, 196], [600, 196]]);
        c.show('vLit', c.p(1, 2.4, 3.2) + c.p(2, 0, 4));
        c.fly('fPage', 2, 0.2, 1.6, [[600, 196], [320, 196]]);
        const done = c.p(2, 1.6, 2.1);
        c.show('facInput', 1 - done);
        c.show('facDone', done);
    }
};

// =====================================================================
// Learn Sec 3: Side-by-Side Repeated Loop — Authentication vs Authorization
// =====================================================================
export const authVsAuthzLoopScene = {
    label: 'Repeating side-by-side comparison: Left shows Authentication confirming Maya\'s identity; Right shows Authorization allowing Maya into her own rewards while blocking her from the Manager Cash Register.',
    loop: true,
    width: 860,
    height: 390,
    steps: [
        { title: 'Left: Authentication asks "Who are you?"', text: 'Maya proves her identity at sign-in. Both sides depend on this identity check first.', seconds: 4.5, follow: [[0, 220]] },
        { title: 'Right: Authorization checks what Maya may touch', text: 'Authenticated as a regular customer, Maya opens her own Rewards ✓—yet Authorization blocks her from Manager Payroll ✗!', seconds: 5.5, follow: [[0, 640]] }
    ],
    art: `
        <rect width="860" height="390" fill="#050816"/>

        <!-- LEFT: AUTHENTICATION -->
        <rect x="20" y="24" width="395" height="342" rx="16" fill="#0b1228" stroke="#38bdf8" stroke-width="2"/>
        <text x="217" y="56" text-anchor="middle" font-size="15.5" font-weight="800" fill="#7dd3fc">1. AUTHENTICATION ("Who are you?")</text>
        <path d="M 102 186 H 264" ${WIRE}/>
        ${art.person(68, 194, '#ec4899', 'Maya')}
        ${art.rack(264, 102, 114, 5, 'Identity Check')}
        <g data-k="authPass" opacity="0">
            <rect x="64" y="294" width="308" height="46" rx="10" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
            <text x="218" y="322" text-anchor="middle" font-size="13" font-weight="700" fill="#6ee7b7">✓ Confirmed: "This visitor is Maya"</text>
        </g>
        ${art.message('authReq', 'ID + Password', 112, '#0284c7')}

        <!-- RIGHT: AUTHORIZATION -->
        <rect x="445" y="24" width="395" height="342" rx="16" fill="#0b1228" stroke="#a78bfa" stroke-width="2"/>
        <text x="642" y="56" text-anchor="middle" font-size="15.5" font-weight="800" fill="#c4b5fd">2. AUTHORIZATION ("What may you do?")</text>
        <text x="642" y="84" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#94a3b8">Known user: Maya (Role: Customer)</text>

        <rect x="478" y="108" width="328" height="96" rx="12" fill="#0f172a" stroke="#10b981" stroke-width="2"/>
        <text x="498" y="140" font-size="13.5" font-weight="700" fill="#e2e8f0">☕ Maya's Loyalty Rewards</text>
        <text data-k="okDoor" x="498" y="176" font-size="13" font-weight="700" font-family="${MONO}" fill="#34d399" opacity="0">✓ ALLOWED (200 OK · Her own data)</text>

        <rect x="478" y="226" width="328" height="96" rx="12" fill="#0f172a" stroke="#fb7185" stroke-width="2"/>
        <text x="498" y="258" font-size="13.5" font-weight="700" fill="#e2e8f0">🔐 Manager Cash Register / Admin</text>
        <text data-k="noDoor" x="498" y="294" font-size="13" font-weight="700" font-family="${MONO}" fill="#fda4af" opacity="0">✗ BLOCKED (403 · Not Staff/Admin!)</text>`,
    update(c) {
        c.fly('authReq', 0, 0.5, 3.0, [[102, 186], [264, 186]]);
        c.show('authPass', Math.max(c.p(0, 2.8, 3.6), c.p(1, 0, 5.5)));
        c.show('okDoor', c.p(1, 0.5, 1.4));
        c.show('noDoor', c.p(1, 1.8, 2.8));
    }
};
