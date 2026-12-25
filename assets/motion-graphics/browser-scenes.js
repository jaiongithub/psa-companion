/**
 * Scenes for Chapter 6: Inside the Browser
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';

const browserBar = (address, width) => `
    <rect width="${width}" height="32" fill="#e2e8f0"/>
    <circle cx="13" cy="16" r="4" fill="#f87171"/><circle cx="26" cy="16" r="4" fill="#fbbf24"/><circle cx="39" cy="16" r="4" fill="#34d399"/>
    <rect x="52" y="5" width="${width - 64}" height="22" rx="11" fill="#ffffff" stroke="#94a3b8"/>
    <text x="64" y="21" font-size="13" fill="#0f172a">${address}</text>`;

/** A file card, centred on its own origin. */
const file = (k, name, color) => `
    <g data-k="${k}" opacity="0">
        <path d="M -34 -40 H 20 L 34 -26 V 40 H -34 Z" fill="#f8fafc" stroke="${color}" stroke-width="3"/>
        <path d="M 20 -40 V -26 H 34" fill="none" stroke="${color}" stroke-width="3"/>
        <path d="M -22 -14 H 20 M -22 -2 H 20 M -22 10 H 6" stroke="#94a3b8" stroke-width="3"/>
        <rect x="-46" y="20" width="92" height="26" rx="6" fill="${color}"/>
        <text y="38" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">${name}</text>
    </g>`;

// =====================================================================
// 1. A page is built in layers
// =====================================================================

const BUILD_SERVER = [715, 215];
const BUILD_SCREEN = [370, 215];

export const pageBuildScene = {
    label: 'Animation: a server sends a browser three files. The HTML brings plain words, the CSS adds colors and layout, and the JavaScript makes the button work.',
    width: 860,
    height: 430,
    steps: [
        { title: 'The HTML arrives first', text: 'It brings the words and the button. The page works, but it is plain. The HTML also names two more files.', seconds: 6.5, follow: [[0, 650], [1, 640], [3.2, 210]] },
        { title: 'Then the CSS', text: 'The style file adds colors, sizes and layout. Not one word has changed.', seconds: 6, follow: [[0, 640], [0.6, 640], [2.8, 210]] },
        { title: 'Then the JavaScript', text: 'The page looks exactly the same. But now there is code waiting for a click.', seconds: 6, follow: [[0, 640], [0.6, 640], [2.8, 210]] },
        { title: 'Someone clicks', text: 'The script runs and changes the number. It happens in the browser, and nothing is sent to the server.', seconds: 6, follow: [[0, 210]] }
    ],
    art: `
        <rect width="860" height="430" fill="#0b1226"/>
        <path d="M 380 215 H 660" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${art.laptop(40, 70, 330, 255, `
            ${browserBar('gadgets.example', 314)}
            <text data-k="empty" x="157" y="140" text-anchor="middle" font-size="15" fill="#64748b">Loading...</text>
            <g data-k="plain" opacity="0" font-family="Georgia, serif" fill="#0f172a">
                <text x="12" y="66" font-size="22" font-weight="700">Laptop</text>
                <text x="12" y="92" font-size="15">$899. Light, quiet and fast.</text>
                <rect x="12" y="106" width="86" height="24" fill="#e2e8f0" stroke="#64748b"/><text x="55" y="123" text-anchor="middle" font-size="14">Add to cart</text>
                <text x="12" y="156" font-size="15">In your cart: 0</text>
            </g>
            <g data-k="styled" opacity="0">
                <rect y="32" width="314" height="210" fill="#ffffff"/>
                <rect y="32" width="314" height="34" fill="#4338ca"/><text x="14" y="55" font-size="16" font-weight="700" fill="#ffffff">Gadgets</text>
                <rect x="14" y="82" width="92" height="92" rx="10" fill="#e0e7ff"/>
                <rect x="34" y="104" width="52" height="34" rx="3" fill="#312e81"/><rect x="38" y="108" width="44" height="26" fill="#a5b4fc"/><path d="M 28 142 H 92 L 86 150 H 34 Z" fill="#4338ca"/>
                <text x="122" y="104" font-size="21" font-weight="700" fill="#4338ca">Laptop</text>
                <text x="122" y="126" font-size="14" fill="#334155">$899. Light, quiet, fast.</text>
                <rect data-k="button" x="122" y="140" width="116" height="34" rx="8" fill="#047857"/><text x="180" y="162" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">Add to cart</text>
                <text x="14" y="212" font-size="16" fill="#0f172a">In your cart:</text>
                <circle data-k="countBg" cx="126" cy="207" r="15" fill="#fbbf24" opacity="0"/>
                <text data-k="count" x="126" y="213" text-anchor="middle" font-size="17" font-weight="700" fill="#0f172a">0</text>
            </g>
            <g data-k="cursor" opacity="0"><path d="M 0 0 V 20 L 5 15 L 10 24 L 14 22 L 10 13 H 17 Z" fill="#0f172a" stroke="#ffffff" stroke-width="1.4"/></g>`)}
        <text x="205" y="366" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>
        ${art.rack(660, 125, 110, 5, 'Server')}
        ${file('html', 'HTML', '#c2410c')}
        ${file('css', 'CSS', '#1d4ed8')}
        ${file('js', 'JavaScript', '#a16207')}
        ${[['Content', '#c2410c', 95], ['Look', '#1d4ed8', 205], ['Behavior', '#a16207', 315]].map(([label, color, x], i) => `
            <g data-k="badge${i}" opacity="0"><rect x="${x - 48}" y="382" width="96" height="30" rx="15" fill="${color}"/><text x="${x}" y="402" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">${label}</text></g>`).join('')}`,

    update(c) {
        ['html', 'css', 'js'].forEach((k, i) => {
            c.fly(k, i, 0.8, 3.6, [BUILD_SERVER, BUILD_SCREEN]);
            c.show(`badge${i}`, c.p(i, 3.8, 4.3));
        });
        const plain = c.p(0, 3.6, 4.1);
        const styled = c.p(1, 3.6, 4.2);
        c.show('empty', 1 - plain);
        c.show('plain', plain * (1 - styled));
        c.show('styled', styled);

        c.show('cursor', c.p(3, 0.2, 0.6));
        c.place('cursor', lerp(270, 184, c.p(3, 0.5, 1.8)), lerp(220, 158, c.p(3, 0.5, 1.8)));
        c.attr('button', 'fill', c.p(3, 2, 2.1) * (1 - c.p(3, 2.5, 2.6)) > 0.5 ? '#064e3b' : '#047857');
        c.text('count', c.linear(3, 2.4, 2.5) >= 1 ? '1' : '0');
        c.show('countBg', c.p(3, 2.4, 2.8));
    }
};

// =====================================================================
// 2. The same-origin policy
// =====================================================================

const PAGE_OUT = [350, 190];
const OWN_SERVER = [700, 100];
const MAIL_SERVER = [700, 312];
const GUARD = [430, 312];

const cloudServer = (x, y, name, color) => `
    <g transform="translate(${x} ${y})">
        <rect x="-62" y="-42" width="124" height="84" rx="10" fill="#1e293b" stroke="${color}" stroke-width="3"/>
        ${[-24, 4].map(dy => `<rect x="-48" y="${dy - 8}" width="96" height="20" rx="4" fill="#0f172a" stroke="#475569"/><circle cx="-36" cy="${dy + 2}" r="3.5" fill="#34d399"/><path d="M -22 ${dy + 2} H 38" stroke="#475569" stroke-width="3"/>`).join('')}
        <text y="64" text-anchor="middle" font-size="15" font-weight="600" fill="#e2e8f0">${name}</text>
    </g>`;

export const sameOriginScene = {
    label: 'Animation: a script on a game site reads data from its own site. Then it asks a mail site for an inbox. The reply arrives, but the browser does not hand it to the script.',
    width: 860,
    height: 430,
    steps: [
        { title: 'A script asks its own site', text: 'You are playing a game. Its script asks games.example, the site it came from, for the high scores.', seconds: 5.5, follow: [[0, 210], [1.2, 230], [3.4, 640]] },
        { title: 'Same origin, so it may read the reply', text: 'The reply comes from the page\'s own origin. The browser passes it on, and the scores appear.', seconds: 5.5, follow: [[0, 640], [0.6, 620], [2.8, 210]] },
        { title: 'Now it asks another site', text: 'The same script asks mail.example for your inbox. You never see this happen.', seconds: 5.5, follow: [[0, 210], [1.2, 230], [3.4, 640]] },
        { title: 'The browser compares the origins', text: 'A reply comes back. Before handing it over, the browser checks: the page is games.example, and the reply is from mail.example.', seconds: 6, follow: [[0, 640], [0.6, 620], [2.8, 430]] },
        { title: 'Different origin, so the script gets nothing', text: 'The mail site did not say that this page may read it, so the browser keeps the reply. The script only learns that it failed.', seconds: 6, follow: [[0, 430], [1.4, 430], [2.6, 210]] }
    ],
    art: `
        <rect width="860" height="430" fill="#0b1226"/>
        <path d="M 350 175 C 470 160 520 110 638 100" fill="none" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        <path d="M 350 235 C 380 300 400 312 638 312" fill="none" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${art.laptop(40, 90, 300, 225, `
            ${browserBar('games.example', 284)}
            <rect y="32" width="284" height="180" fill="#faf5ff"/>
            <text x="14" y="60" font-size="18" font-weight="700" fill="#6b21a8">Star Jumper</text>
            <rect x="14" y="74" width="124" height="94" rx="8" fill="#1e1b4b"/>
            <path d="M 76 92 L 81 107 L 97 107 L 84 116 L 89 131 L 76 122 L 63 131 L 68 116 L 55 107 L 71 107 Z" fill="#fbbf24"/><rect x="46" y="142" width="60" height="8" rx="4" fill="#a78bfa"/>
            <text x="152" y="90" font-size="14" font-weight="700" fill="#0f172a">High scores</text>
            <g data-k="scores" opacity="0" font-size="14" fill="#0f172a"><text x="152" y="114">1. Mia 920</text><text x="152" y="136">2. Sam 870</text><text x="152" y="158">3. Leo 640</text></g>
            <g data-k="failed" opacity="0"><rect x="14" y="178" width="256" height="26" rx="6" fill="#fee2e2"/><text x="142" y="196" text-anchor="middle" font-size="14" font-weight="600" fill="#991b1b">Script: could not read the reply</text></g>`)}
        <text x="190" y="358" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>
        ${cloudServer(...OWN_SERVER, 'games.example', '#a78bfa')}
        ${cloudServer(...MAIL_SERVER, 'mail.example', '#38bdf8')}
        <g data-k="guard" transform="translate(${GUARD[0]} ${GUARD[1]})">
            <path data-k="shield" d="M 0 -48 L 40 -34 V 2 Q 40 32 0 50 Q -40 32 -40 2 V -34 Z" fill="#1e293b" stroke="#64748b" stroke-width="3"/>
        </g>
        <text x="${GUARD[0]}" y="384" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">The browser's rule</text>
        ${art.message('askScores', 'Scores, please', 132, '#6d28d9')}
        ${art.message('gotScores', 'Scores', 84, '#047857')}
        ${art.message('askMail', 'Inbox, please', 126, '#6d28d9')}
        <g data-k="gotMail" opacity="0"><rect x="-30" y="-20" width="60" height="40" rx="5" fill="#e0f2fe" stroke="#0369a1" stroke-width="3"/><path d="M -28 -18 L 0 6 L 28 -18" fill="none" stroke="#0369a1" stroke-width="3"/></g>
        <g data-k="compare" opacity="0">
            <rect x="350" y="180" width="236" height="68" rx="10" fill="#f8fafc"/>
            <text x="364" y="206" font-size="14" fill="#0f172a">Page:</text><text x="414" y="206" font-size="14" font-weight="700" font-family="${MONO}" fill="#6d28d9">games.example</text>
            <text x="364" y="232" font-size="14" fill="#0f172a">Reply:</text><text x="414" y="232" font-size="14" font-weight="700" font-family="${MONO}" fill="#0369a1">mail.example</text>
        </g>
        <g data-k="no" opacity="0"><circle cx="${GUARD[0] + 36}" cy="${GUARD[1] - 36}" r="17" fill="#e11d48" stroke="#ffffff" stroke-width="2"/><path d="M ${GUARD[0] + 29} ${GUARD[1] - 43} l 14 14 m 0 -14 l -14 14" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round"/></g>`,

    update(c) {
        const bend = [500, 135];
        c.fly('askScores', 0, 1, 4.4, [PAGE_OUT, bend, OWN_SERVER]);
        c.fly('gotScores', 1, 0.4, 3.4, [OWN_SERVER, bend, PAGE_OUT, [250, 200]]);
        c.show('scores', c.p(1, 3.4, 4));

        c.fly('askMail', 2, 1, 4.4, [[350, 240], [430, 305], MAIL_SERVER]);

        // The reply stops at the browser's rule and stays there
        c.place('gotMail', lerp(MAIL_SERVER[0], GUARD[0], c.p(3, 0.4, 2.8)), GUARD[1], lerp(1, 0.75, c.p(3, 2.2, 2.8)));
        c.show('gotMail', c.p(3, 0.3, 0.6));
        c.show('compare', c.p(3, 3, 3.5));
        const refused = c.p(4, 0.5, 1);
        c.attr('shield', 'stroke', refused > 0.5 ? '#f43f5e' : c.p(3, 2.8, 3) > 0.5 ? '#fbbf24' : '#64748b');
        c.show('no', refused);
        c.show('failed', c.p(4, 2.4, 3));
    }
};
