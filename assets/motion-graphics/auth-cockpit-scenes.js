/**
 * High-Craft Step-by-Step Neon ScenePlayer Motion Graphics for Authentication Labs 01-14.
 * Every lab shows a vivid normal/flawed flow using harmless parallel characters (Alice / Bob / Maya)
 * and real actors (art.person, art.laptop, art.rack, art.database, flying messages)
 * with zero static box placeholders and zero exact lab spoilers.
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';
const BG = '#050816';
const PANEL = '#0b1228';
const WIRE = 'stroke="#1e293b" stroke-width="5" fill="none"';

const phoneCard = (x, y, title, codeKey, badgeText = 'SMS Code') => `
    <g transform="translate(${x} ${y})">
        <rect width="126" height="174" rx="16" fill="#0f172a" stroke="#38bdf8" stroke-width="2"/>
        <rect x="10" y="18" width="106" height="136" rx="8" fill="#020617"/>
        <text x="63" y="42" text-anchor="middle" font-size="11.5" font-weight="700" fill="#7dd3fc">${title}</text>
        <rect x="18" y="56" width="90" height="58" rx="8" fill="#064e3b" stroke="#10b981"/>
        <text x="63" y="76" text-anchor="middle" font-size="10.5" fill="#a7f3d0">${badgeText}</text>
        <text data-k="${codeKey}" x="63" y="101" text-anchor="middle" font-size="16" font-weight="700" font-family="${MONO}" fill="#ffffff" opacity="0">••••</text>
    </g>`;

// =====================================================================
// Lab 01: Distinct login replies expose which usernames exist
// =====================================================================
export const authLab1DiffRespScene = {
    label: 'Animation: two failed logins produce different server sentences depending on whether the username exists in the database.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Try an unknown username (noah)', text: 'Maya tests username "noah". The database finds no matching row, so the server replies "Invalid username".', seconds: 5, follow: [[0, 220], [2.5, 600]] },
        { title: 'Try a real username with wrong password (bob)', text: 'When "bob" is tested next, the server finds Bob\'s account row and replies "Incorrect password" instead.', seconds: 5.5, follow: [[0, 220], [2.5, 620]] },
        { title: 'Spot the valid account clue', text: 'Once the reply wording confirms Bob exists, you only need to test passwords for Bob.', seconds: 5, follow: [[0, 620]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 332 188 H 458 M 574 188 H 694" ${WIRE}/>
        ${art.person(52, 198, '#ec4899', 'Maya')}
        ${art.laptop(104, 108, 228, 138, `
            <rect width="212" height="122" rx="4" fill="#ffffff"/>
            <rect width="212" height="24" fill="#78350f"/>
            <text x="12" y="16" font-size="11.5" font-weight="700" fill="#fef3c7">Bean Counter Login</text>
            <text data-k="scrUser" x="14" y="54" font-size="12" font-family="${MONO}" fill="#0f172a">user: noah</text>
            <text data-k="scrReply" x="14" y="92" font-size="12" font-weight="700" fill="#64748b" opacity="0">"Invalid username"</text>
        `)}
        ${art.rack(458, 98, 116, 5, 'Cafe Server')}
        ${art.database(694, 122, 104, 126, 'Accounts')}

        <g data-k="popA" opacity="0">
            <rect x="424" y="294" width="196" height="44" rx="10" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
            <text x="522" y="321" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#cbd5e1">"Invalid username"</text>
        </g>
        <g data-k="popB" opacity="0">
            <rect x="630" y="294" width="206" height="44" rx="10" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
            <text x="733" y="321" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#6ee7b7">"Incorrect password" ✓</text>
        </g>

        ${art.message('p1', 'user=noah', 96, '#64748b')}
        ${art.message('p2', 'user=bob', 96, '#059669')}`,
    update(c) {
        const phaseB = c.p(1, 0.1, 0.6) > 0.5;
        c.text('scrUser', phaseB ? 'user: bob' : 'user: noah');
        c.fly('p1', 0, 0.7, 3.5, [[330, 188], [460, 188]]);
        c.show('popA', c.p(0, 3.0, 3.8));
        c.show('scrReply', Math.max(c.p(0, 3.2, 4.0), c.p(1, 2.8, 3.6)));
        c.text('scrReply', phaseB ? '"Incorrect password"' : '"Invalid username"');
        c.fly('p2', 1, 0.7, 3.4, [[330, 188], [460, 188]]);
        c.show('popB', Math.max(c.p(1, 3.0, 3.8), c.p(2, 0.2, 0.8)));
    }
};

// =====================================================================
// Lab 02: 2FA Simple Bypass (Session issued at Step 1 before Step 2 check)
// =====================================================================
export const authLab2SimpleBypassScene = {
    label: 'Animation: after Bob finishes Step 1, the server issues a session cookie right away. If /my-account fails to check Step 2 completion, a direct visit unlocks without the phone code.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Step 1 checks only the password', text: 'Bob submits his password on /login. The server responds with a live session cookie and redirects toward /login2.', seconds: 5, follow: [[0, 260]] },
        { title: 'Step 2 waits on Bob\'s phone', text: '/login2 expects a 4-digit SMS code sent to Bob\'s phone before opening the dashboard.', seconds: 5, follow: [[0, 480]] },
        { title: 'Check whether /my-account checks Step 2', text: 'If /my-account accepts that Step-1 session cookie directly without requiring a finished MFA flag, skipping /login2 opens the account!', seconds: 5.5, follow: [[0, 660]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 332 188 H 496 M 616 126 H 706 M 616 258 H 706" ${WIRE}/>
        ${art.person(48, 198, '#22d3ee', 'Caller')}
        ${art.laptop(98, 108, 228, 138, `
            <rect width="212" height="122" rx="4" fill="#ffffff"/>
            <rect width="212" height="24" fill="#0f172a"/>
            <text x="12" y="16" font-size="11.5" font-weight="700" fill="#7dd3fc">Browser Session</text>
            <text data-k="lapCookie" x="14" y="64" font-size="11.5" font-weight="700" font-family="${MONO}" fill="#059669" opacity="0">Cookie: session=bob_s1</text>
            <text data-k="lapRoute" x="14" y="96" font-size="11.5" fill="#475569">Route: /login → /login2</text>
        `)}

        ${art.rack(496, 106, 120, 5, 'Cafe Server')}

        <!-- Top branch: Phone /login2 -->
        ${phoneCard(706, 22, "Bob's Phone", 'smsNum', 'Wait on /login2')}

        <!-- Bottom branch: /my-account -->
        <rect x="652" y="216" width="184" height="120" rx="14" fill="${PANEL}" stroke="#10b981" stroke-width="2"/>
        <text x="744" y="248" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">/my-account</text>
        <text data-k="acctGate" x="744" y="284" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#fbbf24">Checks session only!</text>
        <text data-k="acctOpen" x="744" y="314" text-anchor="middle" font-size="12.5" font-weight="700" fill="#34d399" opacity="0">✓ Unlocked (420 pts)</text>

        ${art.message('s1Msg', 'Step 1 Session ✓', 132, '#059669')}
        ${art.message('skipMsg', 'GET /my-account', 134, '#22d3ee', '#020617')}`,
    update(c) {
        c.fly('s1Msg', 0, 0.7, 3.6, [[496, 188], [332, 188]]);
        c.show('lapCookie', c.p(0, 3.2, 4.0));
        c.show('smsNum', c.p(1, 0.4, 1.2));
        c.text('smsNum', '4910');
        c.fly('skipMsg', 2, 0.6, 3.8, [[332, 188], [652, 266]]);
        c.text('lapRoute', c.p(2, 0.8, 1.4) > 0.5 ? 'Direct GET /my-account' : 'Route: /login → /login2');
        c.show('acctOpen', c.p(2, 3.4, 4.2));
    }
};

// =====================================================================
// Lab 03: Password Reset Broken Logic (5 Granular Visual Steps)
// =====================================================================
export const authLab3ResetLogicScene = {
    label: 'Granular 5-step animation: Alice requests a password reset, receives an email token link in her inbox, opens the reset form, swaps the hidden username parameter to Bob, and the server overwrites Bob without verifying who owns the token.',
    width: 860,
    height: 430,
    steps: [
        { title: '1. Alice submits Forgot Password', text: 'Alice types "alice" on bean-counter.cafe and clicks Send Reset Email.', seconds: 4.5, follow: [[0, 220]] },
        { title: '2. Server mails a one-time link to Inbox', text: 'The server generates token tk_alice_88 and emails a link straight into Alice\'s Inbox.', seconds: 5, follow: [[0, 480], [2.5, 220]] },
        { title: '3. Clicking the Inbox link opens the form', text: 'Only after opening her email link does Alice see the Set New Password screen—which also holds a hidden username=alice field.', seconds: 5.5, follow: [[0, 220]] },
        { title: '4. Editing the hidden username before saving', text: 'Because the form sends username alongside the token, switching username=alice to username=bob targets Bob instead.', seconds: 5, follow: [[0, 420]] },
        { title: '5. Unbound check updates Bob\'s database row', text: 'The server checks that tk_alice_88 exists, skips checking tokenOwner == form.username, and saves the new password onto Bob!', seconds: 5.5, follow: [[0, 680]] }
    ],
    art: `
        <rect width="860" height="430" fill="${BG}"/>
        <path d="M 326 172 H 460 M 576 172 H 684 M 518 276 V 336 H 326" stroke="#334155" stroke-width="4" stroke-dasharray="8 8" fill="none"/>

        ${art.person(44, 178, '#22d3ee', 'Alice')}
        ${art.laptop(92, 66, 234, 170, `
            <rect width="218" height="24" fill="#e2e8f0"/>
            <text x="12" y="16" font-size="11" font-weight="700" font-family="${MONO}" fill="#0f172a">bean-counter.cafe/forgot</text>
            <g data-k="scrAsk">
                <rect y="24" width="218" height="130" fill="#fffbeb"/>
                <text x="14" y="52" font-size="13" font-weight="800" fill="#78350f">Forgot Password</text>
                <rect x="14" y="64" width="190" height="24" rx="5" fill="#ffffff" stroke="#cbd5e1"/>
                <text x="22" y="80" font-size="12" font-family="${MONO}" fill="#0f172a">user: alice</text>
                <rect data-k="sendBtn" x="14" y="100" width="190" height="28" rx="6" fill="#0284c7"/>
                <text x="109" y="119" text-anchor="middle" font-size="12" font-weight="700" fill="#ffffff">Send Reset Email</text>
            </g>
            <g data-k="scrSent" opacity="0">
                <rect y="24" width="218" height="130" fill="#ecfdf5"/>
                <text x="14" y="66" font-size="13" font-weight="800" fill="#065f46">Email Sent!</text>
                <text x="14" y="92" font-size="11.5" fill="#047857">Open the link delivered to</text>
                <text x="14" y="110" font-size="11.5" fill="#047857">Alice\'s Inbox below first →</text>
            </g>
            <g data-k="scrForm" opacity="0">
                <rect y="24" width="218" height="130" fill="#ffffff"/>
                <text x="14" y="48" font-size="12.5" font-weight="800" fill="#0f172a">Set New Password</text>
                <rect x="14" y="58" width="190" height="22" rx="4" fill="#f1f5f9" stroke="#cbd5e1"/>
                <text x="22" y="73" font-size="11" font-family="${MONO}" fill="#475569">tk_alice_88 · pw=new99</text>
                <rect x="14" y="86" width="190" height="24" rx="4" fill="#fff1f2" stroke="#f43f5e"/>
                <text data-k="hidUser" x="22" y="102" font-size="11.5" font-weight="700" font-family="${MONO}" fill="#be123c">hidden: user=alice</text>
                <rect data-k="saveBtn" x="14" y="116" width="190" height="26" rx="6" fill="#059669"/>
                <text x="109" y="133" text-anchor="middle" font-size="11.5" font-weight="700" fill="#ffffff">Save New Password</text>
            </g>
        `)}

        <!-- Alice Inbox Box (Lower Left) -->
        <rect x="92" y="294" width="234" height="96" rx="12" fill="${PANEL}" stroke="#38bdf8" stroke-width="2"/>
        <text x="110" y="320" font-size="12.5" font-weight="700" fill="#7dd3fc">📧 Alice's Email Inbox</text>
        <g data-k="mailCard" opacity="0">
            <rect x="106" y="330" width="206" height="46" rx="8" fill="#064e3b" stroke="#10b981"/>
            <text x="116" y="349" font-size="11" font-weight="700" font-family="${MONO}" fill="#a7f3d0">Reset: ?token=tk_alice_88</text>
            <text x="116" y="366" font-size="10.5" fill="#6ee7b7">Click link → opens form ↑</text>
        </g>

        ${art.rack(460, 82, 116, 5, 'Reset API')}
        ${art.database(684, 108, 122, 126, 'Accounts DB')}

        <g data-k="dbSaved" opacity="0">
            <rect x="612" y="286" width="224" height="92" rx="12" fill="#450a0a" stroke="#fb7185" stroke-width="2"/>
            <text x="724" y="314" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#fecdd3">Token exists? ✓ Yes</text>
            <text x="724" y="338" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#fda4af">Owner checked? ✗ NO!</text>
            <text x="724" y="362" text-anchor="middle" font-size="12.5" font-weight="800" fill="#ffffff">Saved pw onto BOB!</text>
        </g>

        ${art.message('askPkt', 'reset user=alice', 132, '#0284c7')}
        ${art.message('mailEnv', '✉ Token tk_alice_88', 142, '#059669')}
        ${art.message('rstPost', 'tk_alice + user=bob', 148, '#e11d48')}`,
    update(c) {
        c.fly('askPkt', 0, 1.2, 3.8, [[326, 172], [460, 172]]);
        const sent = c.p(1, 0.1, 0.6);
        c.fly('mailEnv', 1, 0.8, 3.8, [[518, 276], [518, 336], [326, 336]]);
        c.show('mailCard', c.p(1, 3.6, 4.4));

        const formOn = c.p(2, 1.4, 2.2);
        c.show('scrAsk', 1 - sent);
        c.show('scrSent', sent * (1 - formOn));
        c.show('scrForm', formOn);

        const edited = c.p(3, 0.8, 1.8) > 0.5;
        c.text('hidUser', edited ? 'hidden: user=bob  ← EDIT' : 'hidden: user=alice');
        c.fly('rstPost', 4, 0.5, 3.2, [[326, 172], [684, 172]]);
        c.show('dbSaved', c.p(4, 3.0, 4.0));
    }
};

// =====================================================================
// Lab 04: Subtle One-Byte / Period Template Difference
// =====================================================================
export const authLab4SubtleDiffScene = {
    label: 'Animation: two error messages look identical to human eyes, yet one missing trailing period shifts the byte length count.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Developers try to merge both error messages', text: 'After patching Chapter 01, both code branches print "Invalid username or password"—nearly identical to read quickly.', seconds: 5, follow: [[0, 260]] },
        { title: 'Byte Inspector reveals a missing period', text: 'Watch the final character: template A prints no period (28 bytes), while template B leaves a period (29 bytes).', seconds: 5.5, follow: [[0, 560]] },
        { title: 'Follow the outlier across your candidate list', text: 'That single byte outlier points straight to the real username inside the database.', seconds: 5, follow: [[0, 620]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 276 188 H 458 M 574 118 H 644 M 574 260 H 644" ${WIRE}/>
        ${art.person(52, 198, '#ec4899', 'Maya')}
        ${art.laptop(104, 108, 172, 138, `
            <rect width="156" height="122" rx="4" fill="#ffffff"/>
            <rect width="156" height="24" fill="#0f172a"/>
            <text x="10" y="16" font-size="11" font-weight="700" fill="#fde68a">Byte Inspector</text>
            <text x="12" y="56" font-size="11.5" font-family="${MONO}" fill="#334155">Length Watch</text>
            <text data-k="diffBytes" x="12" y="92" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#059669" opacity="0">28 B vs 29 B</text>
        `)}

        ${art.rack(458, 98, 116, 5, 'Templates')}

        <rect x="598" y="56" width="234" height="114" rx="14" fill="${PANEL}" stroke="#64748b" stroke-width="2"/>
        <text x="715" y="88" text-anchor="middle" font-size="13" font-weight="700" fill="#cbd5e1">Unknown user (noah)</text>
        <text data-k="tA" x="715" y="122" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#94a3b8" opacity="0">"...or password" (28 B)</text>

        <rect x="598" y="206" width="234" height="114" rx="14" fill="#064e3b" stroke="#fbbf24" stroke-width="2.5"/>
        <text x="715" y="238" text-anchor="middle" font-size="13" font-weight="700" fill="#fde68a">Valid user (bob) · 1 char extra</text>
        <text data-k="tB" x="715" y="272" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#ffffff" opacity="0">"...or password." (29 B) !</text>

        ${art.message('probeB', 'Byte Diff +1', 108, '#fbbf24', '#020617')}`,
    update(c) {
        c.show('tA', c.p(0, 0.5, 1.5));
        c.show('tB', c.p(1, 0.4, 1.4));
        c.fly('probeB', 1, 1.4, 3.8, [[598, 262], [276, 188]]);
        c.show('diffBytes', Math.max(c.p(1, 3.0, 3.8), c.p(2, 0.2, 0.8)));
    }
};

// =====================================================================
// Lab 05: Why Reverse Proxies Use X-Forwarded-For + Hashing Stopwatch (5 Steps)
// =====================================================================
export const authLab5TimingXffScene = {
    label: 'Animation showing why front reverse proxies attach X-Forwarded-For for two different customers, what happens when the backend trusts editable XFF headers, and how slow password hashing delays replies for valid users.',
    width: 860,
    height: 430,
    steps: [
        { title: '1. Why reverse proxies exist in front of sites', text: 'Two customers (Maya and Sam) connect from different home/cafe IPs through ONE shared Front Reverse Proxy (10.0.0.5).', seconds: 5, follow: [[0, 260]] },
        { title: '2. Why proxies clip X-Forwarded-For onto requests', text: 'Without extra headers, the backend thinks both visitors came from 10.0.0.5! So the proxy pins X-Forwarded-For with each customer\'s IP.', seconds: 5.5, follow: [[0, 440]] },
        { title: '3. Rotating X-Forwarded-For confuses a trusting guard', text: 'If an unguarded rate limiter reads X-Forwarded-For directly instead of verifying the proxy, changing XFF resets the 3-try IP cap.', seconds: 5.5, follow: [[0, 500]] },
        { title: '4. Missing users return fast (12 ms)', text: 'For unknown username "noah", the server finds zero database row, skips slow password hashing, and replies almost instantly.', seconds: 5, follow: [[0, 680]] },
        { title: '5. Real users run slow hashing on long passwords (820 ms)', text: 'For real user "bob", the server churns a long password inside its slow scrambler—lighting up the stopwatch to reveal Bob exists!', seconds: 5.5, follow: [[0, 680]] }
    ],
    art: `
        <rect width="860" height="430" fill="${BG}"/>
        <path d="M 164 114 L 300 198 M 164 288 L 300 198 M 446 198 H 544" stroke="#334155" stroke-width="4" stroke-dasharray="7 7" fill="none"/>

        ${art.person(52, 108, '#ec4899', 'Maya')}
        <text x="52" y="178" text-anchor="middle" font-size="11.5" font-weight="700" font-family="${MONO}" fill="#f9a8d4">203.0.113.45</text>

        ${art.person(52, 282, '#22d3ee', 'Sam')}
        <text data-k="samIp" x="52" y="352" text-anchor="middle" font-size="11.5" font-weight="700" font-family="${MONO}" fill="#67e8f9">198.51.100.77</text>

        <!-- Reverse Proxy Gateway -->
        <g transform="translate(284 102)">
            <rect width="166" height="196" rx="14" fill="#1e293b" stroke="#fbbf24" stroke-width="2.5"/>
            <text x="83" y="34" text-anchor="middle" font-size="14" font-weight="800" fill="#fde68a">Reverse Proxy</text>
            <text x="83" y="56" text-anchor="middle" font-size="11" font-family="${MONO}" fill="#94a3b8">Internal IP: 10.0.0.5</text>
            <rect x="14" y="76" width="138" height="98" rx="8" fill="#0f172a" stroke="#334155"/>
            <text data-k="proxyLine1" x="83" y="106" text-anchor="middle" font-size="11" font-weight="700" font-family="${MONO}" fill="#94a3b8">Both look 10.0.0.5?</text>
            <text data-k="proxyLine2" x="83" y="136" text-anchor="middle" font-size="11" font-weight="700" font-family="${MONO}" fill="#34d399" opacity="0">+ Pins XFF Header</text>
            <text data-k="proxyLine3" x="83" y="160" text-anchor="middle" font-size="10.5" font-family="${MONO}" fill="#fde68a" opacity="0">New bucket per IP!</text>
        </g>

        ${art.rack(530, 102, 110, 5, 'Cafe Server')}

        <!-- Timing Stopwatch Meters on Right -->
        <rect x="664" y="62" width="176" height="122" rx="12" fill="${PANEL}" stroke="#64748b" stroke-width="2"/>
        <text x="752" y="90" text-anchor="middle" font-size="12.5" font-weight="700" fill="#cbd5e1">user=noah (Not Found)</text>
        <rect x="682" y="106" width="140" height="16" rx="8" fill="#1e293b"/>
        <rect data-k="fastBar" x="682" y="106" width="12" height="16" rx="8" fill="#64748b" opacity="0"/>
        <text data-k="tFast" x="752" y="156" text-anchor="middle" font-size="14" font-weight="700" font-family="${MONO}" fill="#94a3b8" opacity="0">12 ms (Hash skipped)</text>

        <rect x="664" y="220" width="176" height="132" rx="12" fill="#064e3b" stroke="#10b981" stroke-width="2.5"/>
        <text x="752" y="248" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a7f3d0">user=bob + Long Pw</text>
        <rect x="682" y="264" width="140" height="16" rx="8" fill="#022c22"/>
        <rect data-k="slowBar" x="682" y="264" width="136" height="16" rx="8" fill="#fbbf24" opacity="0"/>
        <text data-k="tSlow" x="752" y="316" text-anchor="middle" font-size="15" font-weight="800" font-family="${MONO}" fill="#fde68a" opacity="0">820 ms (Slow Hash!)</text>

        ${art.message('pktMaya', 'From Maya', 96, '#ec4899')}
        ${art.message('pktXff', 'XFF: 203.0.113.45', 142, '#059669')}
        ${art.message('pktRot', 'XFF: 1.1.1.2 (Fresh!)', 152, '#f59e0b', '#020617')}`,
    update(c) {
        c.fly('pktMaya', 0, 0.5, 3.5, [[84, 108], [284, 180]]);
        const pinned = c.p(1, 0.4, 1.2) > 0.5;
        c.text('proxyLine1', pinned ? 'Passes real visitor:' : 'Both look 10.0.0.5?');
        c.show('proxyLine2', c.p(1, 0.6, 1.4));
        c.fly('pktXff', 1, 1.2, 4.2, [[450, 198], [530, 198]]);

        const rot = c.p(2, 0.4, 1.2) > 0.5;
        c.text('samIp', rot ? 'XFF rotated: 1.1.1.2' : '198.51.100.77');
        c.fly('pktRot', 2, 1.0, 4.2, [[84, 282], [284, 206], [530, 198]]);
        c.show('proxyLine3', c.p(2, 2.8, 3.8));

        c.show('fastBar', c.p(3, 0.6, 1.4));
        c.show('tFast', c.p(3, 1.0, 1.8));
        c.show('slowBar', c.p(4, 0.6, 2.6));
        c.show('tSlow', c.p(4, 1.8, 2.8));
    }
};

// =====================================================================
// Lab 06: Visual 3-Strike IP Lockout Gauge + Valid Login Reset (5 Steps)
// =====================================================================
export const authLab6IpResetScene = {
    label: 'Realistic 5-step strike animation showing LEDs lighting up on Wrong #1, Wrong #2, slamming Locked at Wrong #3 (3/3), and clearing back to 0/3 when Alice submits a valid sign-in before Strike 3 hits.',
    width: 860,
    height: 430,
    steps: [
        { title: '1. Wrong attempt #1 → 1 / 3 strikes', text: 'Alice guesses a wrong password for Bob. The server lights Strike LED #1 and warns "1 / 3 strikes".', seconds: 4.5, follow: [[0, 260]] },
        { title: '2. Wrong attempt #2 → 2 / 3 strikes', text: 'A second wrong guess lights Strike LED #2 (2 / 3). One more wrong try will trip the 3-strike lock!', seconds: 4.5, follow: [[0, 480]] },
        { title: '3. Wrong attempt #3 → 3 / 3 🔒 LOCKED!', text: 'The 3rd wrong password triggers ALL 3 LEDs red! The server locks Alice\'s IP out for 60 seconds.', seconds: 5, follow: [[0, 640]] },
        { title: '4. Earlier at 2 / 3: Alice signs in cleanly', text: 'If Alice instead sends her OWN valid login (alice:real_pw) before Strike 3 hits, the guard wipes strikes back to 0 / 3!', seconds: 5.5, follow: [[0, 560]] },
        { title: '5. Keep alternating to never trip Strike 3', text: 'By sending 2 guesses then 1 valid sign-in cleanly, the gauge dances 0 → 1 → 2 → 0 without ever reaching 3!', seconds: 5, follow: [[0, 640]] }
    ],
    art: `
        <rect width="860" height="430" fill="${BG}"/>
        <path d="M 332 196 H 474 M 592 196 H 652" ${WIRE}/>
        ${art.person(44, 206, '#22d3ee', 'Alice')}
        ${art.laptop(92, 102, 240, 162, `
            <rect width="224" height="24" fill="#e2e8f0"/>
            <text x="12" y="16" font-size="11" font-weight="700" font-family="${MONO}" fill="#0f172a">bean-counter.cafe/login</text>
            <rect y="24" width="224" height="122" fill="#fffbeb"/>
            <text data-k="lapTry" x="14" y="54" font-size="12.5" font-weight="800" fill="#78350f">Trying: bob / bad_pw_1</text>
            <rect x="14" y="68" width="196" height="42" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
            <text data-k="lapMsg" x="22" y="93" font-size="11.5" font-weight="700" fill="#be123c">Wrong password</text>
        `)}

        ${art.rack(474, 102, 118, 5, 'IP Strike Guard')}

        <!-- Realistic 3-Strike LED Panel on Right -->
        <rect x="646" y="76" width="194" height="260" rx="16" fill="${PANEL}" stroke="#475569" stroke-width="2"/>
        <text x="743" y="108" text-anchor="middle" font-size="13.5" font-weight="800" fill="#e2e8f0">IP Lockout Meter</text>

        <circle data-k="led1" cx="690" cy="156" r="18" fill="#1e293b" stroke="#475569" stroke-width="2.5"/>
        <text x="690" y="161" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">1</text>
        <circle data-k="led2" cx="743" cy="156" r="18" fill="#1e293b" stroke="#475569" stroke-width="2.5"/>
        <text x="743" y="161" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">2</text>
        <circle data-k="led3" cx="796" cy="156" r="18" fill="#1e293b" stroke="#475569" stroke-width="2.5"/>
        <text x="796" y="161" text-anchor="middle" font-size="12" font-weight="800" fill="#ffffff">3</text>

        <text data-k="cntTxt" x="743" y="218" text-anchor="middle" font-size="22" font-weight="800" font-family="${MONO}" fill="#fde68a">0 / 3</text>
        <rect x="664" y="242" width="158" height="44" rx="10" fill="#0f172a" stroke="#334155"/>
        <text data-k="doorState" x="743" y="269" text-anchor="middle" font-size="12.5" font-weight="800" font-family="${MONO}" fill="#34d399">OPEN (Allowed)</text>

        ${art.message('miss1', 'bob:bad1 (#1)', 116, '#d97706', '#020617')}
        ${art.message('miss2', 'bob:bad2 (#2)', 116, '#ea580c')}
        ${art.message('miss3', 'bob:bad3 (#3)', 116, '#dc2626')}
        ${art.message('aliceOk', 'alice:real ✓ (Reset!)', 142, '#059669')}`,
    update(c) {
        c.fly('miss1', 0, 0.4, 2.8, [[332, 196], [474, 196]]);
        c.fly('miss2', 1, 0.4, 2.8, [[332, 196], [474, 196]]);
        c.fly('miss3', 2, 0.4, 2.8, [[332, 196], [474, 196]]);
        c.fly('aliceOk', 3, 0.6, 3.2, [[332, 196], [474, 196]]);

        const s1 = c.linear(0, 2.6, 2.7) >= 1;
        const s2 = c.linear(1, 2.6, 2.7) >= 1;
        const s3 = c.linear(2, 2.6, 2.7) >= 1;
        const s4Reset = c.linear(3, 3.0, 3.1) >= 1;
        const s5Cycle = c.linear(4, 0.4, 0.5) >= 1;

        let count = 0;
        if (s5Cycle) count = 1;
        else if (s4Reset) count = 0;
        else if (s3) count = 3;
        else if (s2) count = 2;
        else if (s1) count = 1;

        const locked = count === 3;
        c.attr('led1', 'fill', locked ? '#e11d48' : count >= 1 ? '#f59e0b' : '#1e293b');
        c.attr('led2', 'fill', locked ? '#e11d48' : count >= 2 ? '#f59e0b' : '#1e293b');
        c.attr('led3', 'fill', locked ? '#e11d48' : '#1e293b');
        c.text('cntTxt', `${count} / 3`);
        c.text('doorState', locked ? '🔒 BLOCKED 60s!' : s4Reset ? '0 / 3 WIPED CLEAN!' : 'OPEN (Allowed)');
        c.attr('doorState', 'fill', locked ? '#fb7185' : '#34d399');

        c.text('lapTry', s5Cycle ? 'Next batch: 2 tries...' : s4Reset ? 'Trying: alice / real_pw ✓' : s3 ? 'Trying: bob / bad_pw_3' : s2 ? 'Trying: bob / bad_pw_2' : 'Trying: bob / bad_pw_1');
        c.text('lapMsg', locked ? '🔒 Locked out for 1 min!' : s4Reset ? '✓ Strikes wiped to 0/3!' : `Strike ${count}/3 logged`);
    }
};

// =====================================================================
// Lab 07: Account Lockout Enumeration (No Lock on Unknown vs Lock on Real User)
// =====================================================================
export const authLab7AccountLockScene = {
    label: 'Animation: throwing repeated failures at an unknown name never locks anything, while repeated misses on a real user trigger an Account Locked warning.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Repeated tries against an unknown account (noah)', text: 'Because "noah" has no row in Accounts, repeated failed attempts simply keep returning the normal wrong-login message.', seconds: 5, follow: [[0, 260]] },
        { title: 'Repeated tries against a real account (bob)', text: 'Once "bob" hits the failure threshold in the database, Bob\'s account flips to locked and prints a cooldown message.', seconds: 5.5, follow: [[0, 600]] },
        { title: 'Spotting who owns an account', text: 'Only real customer usernames can enter a locked state—exposing which name on your candidate list is valid.', seconds: 5, follow: [[0, 620]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 272 188 H 458 M 574 122 H 638 M 574 260 H 638" ${WIRE}/>
        ${art.person(52, 198, '#ec4899', 'Maya')}
        ${art.laptop(104, 108, 168, 138, `
            <rect width="152" height="122" rx="4" fill="#ffffff"/>
            <rect width="152" height="24" fill="#78350f"/>
            <text x="10" y="16" font-size="11" font-weight="700" fill="#fef3c7">5 Rapid Tries</text>
            <text data-k="tryTarget" x="12" y="64" font-size="12" font-weight="700" font-family="${MONO}" fill="#0f172a">Target: noah</text>
        `)}

        ${art.rack(458, 98, 116, 5, 'Account DB')}

        <rect x="614" y="60" width="222" height="114" rx="14" fill="${PANEL}" stroke="#64748b" stroke-width="2"/>
        <text x="725" y="92" text-anchor="middle" font-size="13" font-weight="700" fill="#cbd5e1">user=noah (Not in DB)</text>
        <text data-k="noahRes" x="725" y="132" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#94a3b8" opacity="0">"Invalid login" (Never locks)</text>

        <rect x="614" y="206" width="222" height="114" rx="14" fill="#451a03" stroke="#fbbf24" stroke-width="2.5"/>
        <text x="725" y="238" text-anchor="middle" font-size="13" font-weight="700" fill="#fde68a">user=bob (Real Account)</text>
        <text data-k="bobRes" x="725" y="278" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#fb7185" opacity="0">🔒 "Too many attempts!"</text>

        ${art.message('burst', '5× wrong guesses', 124, '#f59e0b', '#020617')}`,
    update(c) {
        const onBob = c.p(1, 0.1, 0.6) > 0.5;
        c.text('tryTarget', onBob ? 'Target: bob' : 'Target: noah');
        c.fly('burst', 0, 0.6, 3.2, [[272, 188], [458, 188]]);
        c.show('noahRes', c.p(0, 2.8, 3.6));
        c.fly('burst', 1, 0.6, 3.2, [[272, 188], [458, 188]]);
        c.show('bobRes', Math.max(c.p(1, 2.8, 3.6), c.p(2, 0.2, 0.8)));
    }
};

// =====================================================================
// Lab 08: Multiple Credentials Per Single JSON Request
// =====================================================================
export const authLab8MultiCredJsonScene = {
    label: 'Animation: desktop forms count 1 guess per request and hit the 3-request rate limit quickly, whereas a JSON login endpoint accepting an array checks all candidates inside one HTTP call.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Normal desktop guesses hit the 3-request limit', text: 'Each HTML form submits 1 password guess, so 3 requests exhaust the minute-long rate counter immediately.', seconds: 5, follow: [[0, 260]] },
        { title: 'Mobile JSON logins support structured arrays', text: 'With Content-Type: application/json, a single field can hold a list of candidate strings ["p1", "p2", ...].', seconds: 5.5, follow: [[0, 480]] },
        { title: 'Rate counter sees just 1 HTTP request', text: 'If the server loops through the JSON array internally while incrementing the rate limiter only once per HTTP call, all guesses run at once.', seconds: 5.5, follow: [[0, 640]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 326 112 H 498 M 326 266 H 498 M 616 188 H 696" ${WIRE}/>

        <rect x="44" y="48" width="282" height="122" rx="14" fill="${PANEL}" stroke="#64748b" stroke-width="2"/>
        <text x="185" y="82" text-anchor="middle" font-size="13.5" font-weight="700" fill="#cbd5e1">Desktop Form (1 guess / call)</text>
        <text x="185" y="114" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#fda4af">Req #1, #2, #3 → BLOCKED</text>

        <rect x="44" y="202" width="282" height="132" rx="14" fill="#1e1b4b" stroke="#818cf8" stroke-width="2.5"/>
        <text x="185" y="234" text-anchor="middle" font-size="13.5" font-weight="700" fill="#e0e7ff">JSON Request (10 in 1 call)</text>
        <text data-k="jsonBody" x="185" y="270" text-anchor="middle" font-size="11.5" font-family="${MONO}" fill="#a5b4fc" opacity="0">{"user":"bob","pw":["1","2",...]}</text>
        <text data-k="reqCnt" x="185" y="304" text-anchor="middle" font-size="12" font-weight="700" fill="#34d399" opacity="0">HTTP Count = 1 / 3 ✓</text>

        ${art.rack(498, 98, 118, 5, 'JSON Login')}
        ${art.database(696, 122, 112, 126, 'Matched!')}

        ${art.message('arrPkt', 'POST [10 guesses]', 142, '#6366f1')}`,
    update(c) {
        c.show('jsonBody', c.p(1, 0.3, 1.2));
        c.show('reqCnt', c.p(2, 0.2, 1.0));
        c.fly('arrPkt', 2, 0.8, 3.8, [[326, 266], [696, 188]]);
    }
};

// =====================================================================
// Lab 09: Broken 2FA Logic (Editable "verify" Cookie on /login2)
// =====================================================================
export const authLab9Broken2faScene = {
    label: 'Animation: /login2 reads a plain client cookie named verify to decide whose 4-digit OTP code to generate and verify.',
    width: 860,
    height: 380,
    steps: [
        { title: '/my-account now enforces Step 2', text: 'You can no longer skip /login2 directly! The server asks /login2 whose 2FA code is being verified.', seconds: 5, follow: [[0, 260]] },
        { title: 'Notice the plain verify=alice cookie', text: 'Your browser holds a plain cookie telling the server verify=alice. Changing it swaps which customer\'s account /login2 checks.', seconds: 5.5, follow: [[0, 480]] },
        { title: 'Trigger and solve Bob\'s 4-digit check', text: 'Loading GET /login2 with verify=bob creates a fresh temporary OTP on Bob\'s session—and submitting codes against it opens Bob\'s dashboard.', seconds: 5.5, follow: [[0, 640]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 294 188 H 488 M 604 188 H 696" ${WIRE}/>
        ${art.person(48, 198, '#22d3ee', 'Alice')}

        <rect x="114" y="122" width="180" height="128" rx="14" fill="${PANEL}" stroke="#38bdf8" stroke-width="2"/>
        <text x="204" y="156" text-anchor="middle" font-size="13.5" font-weight="700" fill="#7dd3fc">Cookie Jar</text>
        <text data-k="verC" x="204" y="198" text-anchor="middle" font-size="14" font-weight="700" font-family="${MONO}" fill="#fde68a">verify=alice</text>

        ${art.rack(488, 98, 116, 5, '/login2')}
        ${phoneCard(698, 96, "Target Phone", 'bobOtp', '4-digit OTP')}

        ${art.message('verPkt', 'Cookie: verify=bob', 140, '#f59e0b', '#020617')}`,
    update(c) {
        const swapped = c.p(1, 0.4, 1.2) > 0.5;
        c.text('verC', swapped ? 'verify=bob ← edited' : 'verify=alice');
        c.fly('verPkt', 2, 0.6, 3.2, [[294, 188], [488, 188]]);
        c.show('bobOtp', c.p(2, 2.6, 3.6));
        c.text('bobOtp', '0842');
    }
};

// =====================================================================
// Lab 10: Offline Password Cracking (Base64 Cookie + MD5 Wordlist)
// =====================================================================
export const authLab10OfflineCrackScene = {
    label: 'Animation: unpacking a leaked stay-logged-in cookie with Base64 reveals Bob\'s username and MD5 password digest, which is matched offline against candidate words.',
    width: 860,
    height: 380,
    steps: [
        { title: 'A leaked cookie shows up in your server log', text: 'An existing script comment leaked Bob\'s stay-logged-in cookie (ending in =) cleanly into the Attacker Log.', seconds: 5, follow: [[0, 220]] },
        { title: 'Step 1: Unpack Base64 with no secret key', text: 'Decoding the Base64 string turns gibberish straight into readable username + colon + 32-char MD5 digest.', seconds: 5.5, follow: [[0, 440]] },
        { title: 'Step 2: Hash candidate words offline to match MD5', text: 'Compute MD5 for candidate passwords locally until a digest matches Bob\'s leaked hash identically.', seconds: 5.5, follow: [[0, 660]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 278 188 H 630" ${WIRE}/>

        <rect x="40" y="106" width="238" height="154" rx="14" fill="${PANEL}" stroke="#38bdf8" stroke-width="2"/>
        <text x="159" y="142" text-anchor="middle" font-size="13.5" font-weight="700" fill="#7dd3fc">Leaked VIP Cookie</text>
        <text x="159" y="182" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#fde68a">Ym9iOjVhMTA1ZT...</text>
        <text data-k="b64Out" x="159" y="226" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#34d399" opacity="0">bob:5a105e8b9d...</text>

        <rect x="336" y="106" width="194" height="154" rx="14" fill="#1e1b4b" stroke="#818cf8" stroke-width="2"/>
        <text x="433" y="142" text-anchor="middle" font-size="13.5" font-weight="700" fill="#e0e7ff">Offline Hasher</text>
        <text x="433" y="182" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#a5b4fc">md5("123456")</text>
        <text x="433" y="210" text-anchor="middle" font-size="12" font-family="${MONO}" fill="#67e8f9">md5("espresso")</text>

        <rect x="588" y="106" width="234" height="154" rx="14" fill="#064e3b" stroke="#10b981" stroke-width="2.5"/>
        <text x="705" y="142" text-anchor="middle" font-size="13.5" font-weight="700" fill="#a7f3d0">Match Found Offline ✓</text>
        <text data-k="cracked" x="705" y="196" text-anchor="middle" font-size="15" font-weight="800" font-family="${MONO}" fill="#ffffff" opacity="0">bob / espresso</text>

        ${art.message('md5Pkt', 'Digest Matches!', 120, '#059669')}`,
    update(c) {
        c.show('b64Out', c.p(1, 0.3, 1.2));
        c.fly('md5Pkt', 2, 0.7, 3.2, [[433, 188], [588, 188]]);
        c.show('cracked', c.p(2, 2.8, 3.8));
    }
};

// =====================================================================
// Lab 11: Password Reset Poisoning via X-Forwarded-Host
// =====================================================================
export const authLab11ResetPoisonScene = {
    label: 'Animation: injecting an X-Forwarded-Host header tricks proxy-aware reset code into emailing Bob a reset link pointing at your Attacker Log.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Caller triggers reset for Bob with X-Forwarded-Host', text: 'Your request asks /forgot-password to reset Bob, while attaching an X-Forwarded-Host pointing to your log server.', seconds: 5.5, follow: [[0, 260]] },
        { title: 'Backend writes the injected host into the email link', text: 'Trusting the header verbatim, the cafe server mails Bob a link carrying Bob\'s secret token pointed at your server.', seconds: 5.5, follow: [[0, 560]] },
        { title: 'Bob clicks his email link and leaks the token', text: 'When Bob opens the link in his inbox, his browser sends his token right into your Attacker Server Log!', seconds: 5.5, follow: [[0, 680]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 272 188 H 410 M 526 118 H 646 M 526 260 H 646" ${WIRE}/>
        ${art.person(48, 198, '#22d3ee', 'Caller')}
        ${art.laptop(98, 114, 174, 130, `
            <rect width="158" height="114" rx="4" fill="#ffffff"/>
            <rect width="158" height="24" fill="#1e293b"/>
            <text x="10" y="16" font-size="10.5" font-weight="700" fill="#fde68a">Reset Request</text>
            <text x="10" y="54" font-size="10.5" font-family="${MONO}" fill="#334155">user=bob</text>
            <text x="10" y="80" font-size="10.5" font-weight="700" font-family="${MONO}" fill="#e11d48">XFF-Host: evil.log</text>
        `)}

        ${art.rack(410, 98, 116, 5, 'Mailer')}

        <rect x="614" y="48" width="222" height="118" rx="14" fill="${PANEL}" stroke="#fbbf24" stroke-width="2"/>
        <text x="725" y="80" text-anchor="middle" font-size="13" font-weight="700" fill="#fde68a">Bob's Email Inbox</text>
        <text data-k="mailLink" x="725" y="122" text-anchor="middle" font-size="11.5" font-family="${MONO}" fill="#fda4af" opacity="0">https://evil.log/?tk=91b</text>

        <rect x="614" y="204" width="222" height="122" rx="14" fill="#064e3b" stroke="#10b981" stroke-width="2.5"/>
        <text x="725" y="238" text-anchor="middle" font-size="13" font-weight="700" fill="#a7f3d0">Attacker Server Log</text>
        <text data-k="caughtTk" x="725" y="280" text-anchor="middle" font-size="13" font-weight="700" font-family="${MONO}" fill="#ffffff" opacity="0">Caught: tk=91b ✓</text>

        ${art.message('poisPkt', 'XFF-Host: evil.log', 128, '#f43f5e')}
        ${art.message('clickPkt', 'GET /?tk=91b', 112, '#059669')}`,
    update(c) {
        c.fly('poisPkt', 0, 0.7, 3.5, [[272, 188], [410, 188]]);
        c.show('mailLink', c.p(1, 0.3, 1.2));
        c.fly('clickPkt', 2, 0.6, 3.4, [[725, 166], [725, 204]]);
        c.show('caughtTk', c.p(2, 3.0, 3.8));
    }
};

// =====================================================================
// Lab 12: Brute-Forcing a Predictable Stay-Logged-In Cookie
// =====================================================================
export const authLab12StayCookieBruteScene = {
    label: 'Animation: once you unpack your own stay-logged-in cookie pattern Base64(user:md5(pw)), you can construct candidate cookies for Bob directly and test /my-account with zero rate limit.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Inspect your own Alice VIP cookie first', text: 'Even without leaking anyone else\'s cookie, decoding your own cookie shows Base64(alice + ":" + md5(password)).', seconds: 5, follow: [[0, 220]] },
        { title: 'Pack candidate cookies for Bob', text: 'For every word in the password list, you build Base64("bob:" + md5(guess)) straight on your machine.', seconds: 5.5, follow: [[0, 460]] },
        { title: '/my-account accepts the matching cookie directly', text: 'Sending each forged cookie to /my-account has no lockout guard—the right word unlocks Bob\'s page immediately!', seconds: 5.5, follow: [[0, 660]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 326 188 H 506 M 622 188 H 696" ${WIRE}/>
        ${art.person(48, 198, '#22d3ee', 'Caller')}
        ${art.laptop(98, 108, 228, 138, `
            <rect width="212" height="122" rx="4" fill="#ffffff"/>
            <rect width="212" height="24" fill="#0f172a"/>
            <text x="12" y="16" font-size="11.5" font-weight="700" fill="#7dd3fc">Cookie Builder</text>
            <text x="14" y="54" font-size="11" font-family="${MONO}" fill="#334155">Pattern: user:md5(pw)</text>
            <text data-k="buildFor" x="14" y="88" font-size="11.5" font-weight="700" font-family="${MONO}" fill="#059669" opacity="0">b64("bob:"+md5(w))</text>
        `)}

        ${art.rack(506, 98, 116, 5, '/my-account')}
        ${art.database(696, 122, 114, 126, 'No Limit')}

        <g data-k="okBanner" opacity="0">
            <rect x="468" y="294" width="338" height="44" rx="10" fill="#064e3b" stroke="#10b981" stroke-width="2"/>
            <text x="637" y="321" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#6ee7b7">Matching cookie grants Bob's session ✓</text>
        </g>

        ${art.message('forged', 'Cookie: stay=Ym9i...', 146, '#6366f1')}`,
    update(c) {
        c.show('buildFor', c.p(1, 0.3, 1.2));
        c.fly('forged', 2, 0.6, 3.6, [[326, 188], [506, 188]]);
        c.show('okBanner', c.p(2, 3.2, 4.0));
    }
};

// =====================================================================
// Lab 13 (Expert): Two-Guess Session Kill + Fresh Step-1 Re-Login Cycle
// =====================================================================
export const authLab13Brute2faCycleScene = {
    label: 'Animation: /login2 destroys your session after 2 wrong 4-digit OTP tries, yet logging back into Step 1 creates a brand-new session so automated batches keep testing cleanly.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Session expires after 2 wrong OTPs', text: 'In a single browser session, submitting wrong code #1 and wrong code #2 forces /login2 to wipe your session cookie.', seconds: 5, follow: [[0, 260]] },
        { title: 'Step-1 password is already known!', text: 'Because you already have Bob\'s Step-1 password, posting /login opens a brand-new verified-Step-1 session anytime.', seconds: 5.5, follow: [[0, 480]] },
        { title: 'Loop Step-1 → 2 guesses until unlocked', text: 'Repeating Step 1 → 2 OTP guesses → Step 1 automatically tests every candidate code cleanly around the per-session limit.', seconds: 5.5, follow: [[0, 640]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 278 188 H 458 M 574 188 H 696" ${WIRE}/>
        ${art.person(48, 198, '#22d3ee', 'Script')}

        <rect x="110" y="108" width="168" height="150" rx="14" fill="${PANEL}" stroke="#38bdf8" stroke-width="2"/>
        <text x="194" y="142" text-anchor="middle" font-size="13" font-weight="700" fill="#7dd3fc">Session Cycle</text>
        <text data-k="cycLbl" x="194" y="182" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#fde68a">Session #1 (0/2)</text>
        <text data-k="relogLbl" x="194" y="224" text-anchor="middle" font-size="11.5" font-weight="700" fill="#34d399" opacity="0">POST /login → New ✓</text>

        ${art.rack(458, 98, 116, 5, '/login2 Guard')}

        <rect x="652" y="108" width="184" height="150" rx="14" fill="#064e3b" stroke="#fbbf24" stroke-width="2"/>
        <text x="744" y="144" text-anchor="middle" font-size="13" font-weight="700" fill="#fde68a">Per-Session Limit</text>
        <text data-k="wiped" x="744" y="186" text-anchor="middle" font-size="12" font-weight="700" font-family="${MONO}" fill="#fda4af" opacity="0">Killed on try #2</text>
        <text data-k="solvedCyc" x="744" y="226" text-anchor="middle" font-size="12.5" font-weight="700" font-family="${MONO}" fill="#ffffff" opacity="0">Session #3 Matched ✓</text>

        ${art.message('tryOtp', 'OTP Batch (2)', 116, '#0284c7')}`,
    update(c) {
        const cyc2 = c.p(1, 0.3, 1.0) > 0.5;
        const cyc3 = c.p(2, 1.5, 2.5) > 0.5;
        c.text('cycLbl', cyc3 ? 'Session #3 (Match)' : cyc2 ? 'Session #2 (0/2)' : 'Session #1 (2/2)');
        c.show('wiped', c.p(0, 1.5, 2.5));
        c.show('relogLbl', c.p(1, 0.4, 1.4));
        c.fly('tryOtp', 2, 0.5, 3.2, [[278, 188], [458, 188]]);
        c.show('solvedCyc', c.p(2, 2.6, 3.6));
    }
};

// =====================================================================
// Lab 14 (Finale): Change-Password Validation Order Oracle
// =====================================================================
export const authLab14ChangePwBruteScene = {
    label: 'Animation: when /my-account/change-password validates current-password before verifying whether the two new passwords match, an intentional mismatch detects a real password silently.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Submit form targeting another user + mismatched new passwords', text: 'While signed in as Alice, you send username=bob, a guess in current-password, and deliberately set new-1 ≠ new-2.', seconds: 5.5, follow: [[0, 260]] },
        { title: 'Gate 1 checks current-password FIRST', text: 'When the guess is wrong, Gate 1 rejects you early with "Current password is incorrect"—never reaching Gate 2.', seconds: 5, follow: [[0, 520]] },
        { title: 'Gate 2 triggers ONLY when current-password is right!', text: 'The moment the message flips to "New passwords do not match", you know the guess was Bob\'s real password—while keeping Bob\'s password unchanged!', seconds: 6, follow: [[0, 680]] }
    ],
    art: `
        <rect width="860" height="380" fill="${BG}"/>
        <path d="M 308 188 H 430 M 546 118 H 628 M 546 258 H 628" ${WIRE}/>
        ${art.person(44, 198, '#22d3ee', 'Alice')}
        ${art.laptop(92, 108, 216, 146, `
            <rect width="200" height="130" rx="4" fill="#ffffff"/>
            <rect width="200" height="24" fill="#0f172a"/>
            <text x="10" y="16" font-size="11" font-weight="700" fill="#7dd3fc">Change Password</text>
            <text x="10" y="48" font-size="11" font-family="${MONO}" fill="#334155">user=bob</text>
            <text data-k="guessPw" x="10" y="72" font-size="11" font-weight="700" font-family="${MONO}" fill="#0284c7">cur=wrong_pw</text>
            <text x="10" y="96" font-size="10.5" font-family="${MONO}" fill="#be123c">new1=aaa · new2=bbb</text>
        `)}

        ${art.rack(430, 98, 116, 5, 'Check Order')}

        <rect x="614" y="54" width="224" height="114" rx="14" fill="${PANEL}" stroke="#64748b" stroke-width="2"/>
        <text x="726" y="88" text-anchor="middle" font-size="13" font-weight="700" fill="#cbd5e1">Gate 1 Failed (Wrong guess)</text>
        <text data-k="g1Txt" x="726" y="128" text-anchor="middle" font-size="11.5" font-family="${MONO}" fill="#fda4af" opacity="0">"Current password incorrect"</text>

        <rect x="614" y="202" width="224" height="122" rx="14" fill="#064e3b" stroke="#10b981" stroke-width="2.5"/>
        <text x="726" y="236" text-anchor="middle" font-size="13" font-weight="700" fill="#a7f3d0">Gate 1 Passed → Gate 2 Hit!</text>
        <text data-k="g2Txt" x="726" y="274" text-anchor="middle" font-size="11.5" font-weight="700" font-family="${MONO}" fill="#ffffff" opacity="0">"New passwords do not match"</text>
        <text data-k="g2Note" x="726" y="302" text-anchor="middle" font-size="11" fill="#6ee7b7" opacity="0">(Password leaked &amp; kept safe!)</text>

        ${art.message('ordPkt', 'cur + new1≠new2', 124, '#059669')}`,
    update(c) {
        const rightGuess = c.p(2, 0.1, 0.6) > 0.5;
        c.text('guessPw', rightGuess ? 'cur=espresso ✓' : 'cur=wrong_pw');
        c.show('g1Txt', c.p(1, 0.4, 1.2));
        c.fly('ordPkt', 2, 0.5, 3.0, [[308, 188], [430, 188]]);
        c.show('g2Txt', c.p(2, 2.2, 3.2));
        c.show('g2Note', c.p(2, 3.0, 4.0));
    }
};
