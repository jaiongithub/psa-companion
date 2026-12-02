/**
 * Scenes for the Path Traversal background page
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';
const FOLDER = '#fbbf24';

/** A labelled folder or file, centred on its own origin. */
const item = (k, name, isFile = false) => {
    const w = Math.max(96, name.length * 9.5 + 52);
    const icon = isFile
        ? `<path d="M -7 -10 H 3 L 8 -5 V 10 H -7 Z" fill="#e2e8f0"/><path d="M 3 -10 V -5 H 8" fill="none" stroke="#64748b"/>`
        : `<path d="M -11 -8 H -3 L 0 -5 H 11 V 9 H -11 Z" fill="${FOLDER}"/>`;
    return `
        <g data-k="${k}" opacity="0">
            <rect data-k="${k}Box" x="${-w / 2}" y="-21" width="${w}" height="42" rx="9" fill="#1e293b" stroke="${isFile ? '#64748b' : '#a16207'}" stroke-width="2"/>
            <g transform="translate(${-w / 2 + 22} 0)">${icon}</g>
            <text x="16" y="5" text-anchor="middle" font-size="15" font-weight="700" font-family="${MONO}" fill="#f8fafc">${name}</text>
        </g>`;
};

const link = (k, [x1, y1], [x2, y2]) =>
    `<path data-k="${k}" d="M ${x1} ${y1 + 21} V ${(y1 + y2) / 2} H ${x2} V ${y2 - 21}" fill="none" stroke="#475569" stroke-width="3" opacity="0"/>`;

const highlight = (c, k, isOn, base) => {
    c.attr(`${k}Box`, 'stroke', isOn ? '#22d3ee' : base);
    c.attr(`${k}Box`, 'stroke-width', isOn ? 4 : 2);
    c.attr(`${k}Box`, 'fill', isOn ? '#164e63' : '#1e293b');
};

// =====================================================================
// 1. A folder tree grows
// =====================================================================

const TREE = {
    root: { at: [380, 46], name: '/', step: 3 },
    etc: { at: [220, 132], name: 'etc', step: 2, parent: 'root' },
    home: { at: [380, 132], name: 'home', step: 2, parent: 'root' },
    var: { at: [540, 132], name: 'var', step: 2, parent: 'root' },
    maya: { at: [380, 218], name: 'maya', step: 2, parent: 'home' },
    www: { at: [540, 218], name: 'www', step: 2, parent: 'var' },
    photos: { at: [380, 304], name: 'photos', step: 1, parent: 'maya' },
    images: { at: [540, 304], name: 'images', step: 1, parent: 'www' },
    hosts: { at: [220, 218], name: 'hosts', isFile: true, parent: 'etc', step: 0 },
    cat: { at: [380, 390], name: 'cat.png', isFile: true, parent: 'photos', step: 0 },
    pic: { at: [540, 390], name: '218.png', isFile: true, parent: 'images', step: 0 }
};
const ROUTE = ['root', 'var', 'www', 'images', 'pic'];
const ROUTE_TEXT = ['/', '/var', '/var/www', '/var/www/images', '/var/www/images/218.png'];

export const treeScene = {
    label: 'Animation: files are put into folders, folders are put into other folders, and everything ends up under one root folder. A marker then follows the route from the root to one picture.',
    width: 760,
    height: 490,
    narrowWidth: 450,
    steps: [
        { title: 'A computer stores files', text: 'A settings file, a photo of a cat, a product picture. With thousands of them, you need some order.', seconds: 5 },
        { title: 'Folders keep related files together', text: 'Cat photos go in one folder and product pictures in another.', seconds: 5 },
        { title: 'Folders can sit inside other folders', text: 'Maya\'s photos are in her own folder. The shop\'s pictures belong to a website.', seconds: 6 },
        { title: 'One folder is above all the rest', text: 'It is called the root and is written as a single slash. Upside down, the whole thing looks like a tree.', seconds: 6 },
        { title: 'A path is the route to a file', text: 'Start at the root and write down each folder you pass, with slashes between. That gives /var/www/images/218.png.', seconds: 9 }
    ],
    art: `
        <rect width="760" height="490" fill="#0b1226"/>
        ${Object.entries(TREE).filter(([, n]) => n.parent).map(([k, n]) => link(`link-${k}`, TREE[n.parent].at, n.at)).join('')}
        ${Object.entries(TREE).map(([k, n]) => item(k, n.name, n.isFile)).join('')}
        <text data-k="rootTag" x="440" y="51" font-size="15" font-weight="600" fill="#fde68a" opacity="0">the root</text>
        <circle data-k="dot" r="9" fill="#22d3ee" stroke="#ffffff" stroke-width="2" opacity="0"/>
        <g data-k="strip" opacity="0">
            <rect x="225" y="434" width="310" height="42" rx="10" fill="#020617" stroke="#22d3ee" stroke-width="2"/>
            <text data-k="path" x="242" y="461" font-size="17" font-weight="700" font-family="${MONO}" fill="#67e8f9"></text>
        </g>`,
    update(c) {
        const along = c.linear(4, 0.8, 6.8) * (ROUTE.length - 1);
        const reached = Math.floor(along + 0.02);
        const started = c.linear(4, 0.3, 0.4) >= 1;
        Object.entries(TREE).forEach(([k, n], i) => {
            const p = n.step === 0 ? c.p(0, 0.3 + (i - 8) * 1.2, 0.9 + (i - 8) * 1.2) : c.p(n.step, 0.4 + (i % 3) * 0.5, 1.1 + (i % 3) * 0.5);
            c.place(k, n.at[0], n.at[1], lerp(0.6, 1, p));
            c.show(k, p);
            highlight(c, k, started && ROUTE.indexOf(k) !== -1 && ROUTE.indexOf(k) <= reached, n.isFile ? '#64748b' : '#a16207');
            if (n.parent) {
                const later = Math.max(n.step, TREE[n.parent].step);
                c.show(`link-${k}`, c.p(later, 1.8, 2.6));
            }
        });
        c.show('rootTag', c.p(3, 1.5, 2.1));
        c.show('strip', c.p(4, 0.2, 0.6));
        c.text('path', started ? ROUTE_TEXT[Math.min(reached, 4)] : '');
        const leg = Math.min(Math.floor(along), ROUTE.length - 2);
        const [a, b] = [TREE[ROUTE[leg]].at, TREE[ROUTE[leg + 1]].at];
        const q = Math.min(1, along - leg);
        // Follow the line from the bottom of one box to the top of the next.
        const [y1, y2, mid] = [a[1] + 21, b[1] - 21, (a[1] + b[1]) / 2];
        const x = a[0] === b[0] ? b[0] : lerp(a[0], b[0], Math.min(1, Math.max(0, (q - 0.15) / 0.7)));
        const y = a[0] === b[0] ? lerp(y1, y2, q) : q < 0.15 ? lerp(y1, mid, q / 0.15) : q > 0.85 ? lerp(mid, y2, (q - 0.85) / 0.15) : mid;
        c.show('dot', started && along < 4 ? 1 : 0);
        c.place('dot', x, y);
    }
};

// =====================================================================
// 2. Walking with . and ..
// =====================================================================

const WALK = {
    root: { at: [215, 46], name: '/' },
    etc: { at: [90, 132], name: 'etc', parent: 'root' },
    home: { at: [215, 132], name: 'home', parent: 'root' },
    var: { at: [340, 132], name: 'var', parent: 'root' },
    maya: { at: [215, 218], name: 'maya', parent: 'home' },
    photos: { at: [120, 304], name: 'photos', parent: 'maya' },
    notes: { at: [320, 304], name: 'notes.txt', isFile: true, parent: 'maya' }
};
// step → [piece typed, where you end up]
const MOVES = [null, ['.', 'photos'], ['..', 'maya'], ['..', 'home'], ['..', 'root'], ['..', 'root'], ['home', 'home'], ['maya', 'maya'], ['notes.txt', 'notes']];

const walker = `
    <g data-k="me">
        <path d="M 0 0 L -12 -18 A 14 14 0 1 1 12 -18 Z" fill="#22d3ee" stroke="#ffffff" stroke-width="2"/>
        <circle cy="-25" r="5" fill="#ffffff"/>
    </g>`;

export const walkScene = {
    label: 'Animation: a marker starts in the photos folder. One dot stays, two dots move up one level, and at the root two dots stay. Names then move down to a file.',
    width: 900,
    height: 420,
    steps: [
        { title: 'You are in the photos folder', text: 'Its full path is /home/maya/photos. Every move starts from where you are now.', seconds: 4.5, follow: [[0, 210]] },
        { title: 'One dot: stay here', text: 'A single dot means this folder, so nothing changes.', seconds: 4.5, follow: [[0, 210], [1.4, 210], [2.2, 690]] },
        { title: 'Two dots: up one level', text: 'From photos you move to its parent, maya.', seconds: 4.5, follow: [[0, 690], [0.6, 210]] },
        { title: 'Two dots again: up once more', text: 'Now you are in home.', seconds: 4, follow: [[0, 210]] },
        { title: 'And again: you reach the root', text: 'The root is the top of the tree.', seconds: 4, follow: [[0, 210]] },
        { title: 'At the root, two dots stay put', text: 'There is no folder above the root. Linux keeps you there and reports no error.', seconds: 5, follow: [[0, 210]] },
        { title: 'A name moves down', text: 'The word home takes you into that folder.', seconds: 4, follow: [[0, 210]] },
        { title: 'Another name, another level', text: 'Now you are in maya.', seconds: 4, follow: [[0, 210]] },
        { title: 'The last name is the file', text: 'All these moves can be written on one line, with slashes between them. That line is a path.', seconds: 6, follow: [[0, 210], [2.4, 210], [3.4, 690]] }
    ],
    art: `
        <rect width="900" height="420" fill="#0b1226"/>
        ${Object.entries(WALK).filter(([, n]) => n.parent).map(([k, n]) => link(`link-${k}`, WALK[n.parent].at, n.at)).join('')}
        ${Object.entries(WALK).map(([k, n]) => item(k, n.name, n.isFile)).join('')}
        <path data-k="ceiling" d="M 75 12 H 355" stroke="#fbbf24" stroke-width="6" stroke-linecap="round" opacity="0"/>
        ${walker}
        <rect x="535" y="50" width="340" height="320" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="557" y="82" font-size="15" font-weight="700" fill="#e2e8f0">The moves so far</text>
        ${MOVES.map((m, i) => m ? `<g data-k="move${i}" opacity="0"><rect x="557" y="${72 + i * 25}" width="298" height="22" rx="5" fill="#0f172a"/><text x="568" y="${88 + i * 25}" font-size="14.5" font-weight="700" font-family="${MONO}" fill="#fde68a">${m[0]}</text><text x="845" y="${88 + i * 25}" text-anchor="end" font-size="14" fill="#cbd5e1">${m[1] === 'root' ? (i === 5 ? 'still at /' : 'at /') : m[1] === 'photos' ? 'still in photos' : m[1] === 'notes' ? 'found the file' : `in ${m[1]}`}</text></g>` : '').join('')}
        <text data-k="full" x="557" y="338" font-size="14.5" font-weight="700" font-family="${MONO}" fill="#67e8f9"></text>
        <text data-k="full2" x="557" y="358" font-size="14.5" font-weight="700" font-family="${MONO}" fill="#67e8f9"></text>`,
    update(c) {
        let pos = [...WALK.photos.at];
        let here = 'photos';
        let hop = 0;
        MOVES.forEach((move, i) => {
            if (!move) return;
            const p = c.p(i, 0.9, 2.2);
            const to = WALK[move[1]].at;
            pos = [lerp(pos[0], to[0], p), lerp(pos[1], to[1], p)];
            if (p > 0 && p < 1) hop = Math.sin(p * Math.PI) * (i === 1 || i === 5 ? 12 : 0);
            if (c.linear(i, 2.1, 2.2) >= 1) here = move[1];
            c.show(`move${i}`, c.p(i, 0.2, 0.7));
        });
        Object.entries(WALK).forEach(([k, n]) => {
            c.place(k, ...n.at);
            c.show(k, 1);
            if (n.parent) c.show(`link-${k}`, 1);
            highlight(c, k, here === k, n.isFile ? '#64748b' : '#a16207');
        });
        c.place('me', pos[0] - 46, pos[1] - 15 - hop, 0.66);
        c.show('ceiling', c.p(5, 0.4, 0.8) * (1 - c.p(6, 0, 0.4)));
        const done = c.linear(8, 2.6, 4.2);
        c.type('full', './../../../../', done * 2 > 1 ? 1 : done * 2);
        c.type('full2', 'home/maya/notes.txt', Math.max(0, done * 2 - 1));
    }
};

// =====================================================================
// 3. How a picture travels from disk to page
// =====================================================================

const LAP = [250, 190];
const APP_IN = [372, 190];
const APP = [465, 250];
const DISK = [735, 232];

const picture = (k, scale = 1) => `
    <g data-k="${k}" opacity="0"><g transform="scale(${scale})">
        <rect x="-34" y="-26" width="68" height="52" rx="6" fill="#ecfdf5" stroke="#10b981" stroke-width="2"/>
        <path d="M -22 14 V -8 Q -15 -3 -8 -6 Q -3 4 12 4 Q 22 6 22 14 Z" fill="#f97316"/><rect x="-23" y="14" width="46" height="4" rx="2" fill="#475569"/>
    </g></g>`;

export const imageScene = {
    label: 'Animation: a page needs a picture. The browser asks for it by name, the program adds the name to its folder, the operating system opens that file, and its contents travel back to the browser.',
    width: 900,
    height: 440,
    steps: [
        { title: 'The page mentions a picture', text: 'The shop page has arrived, but it only contains the picture\'s address. The browser must ask for the picture itself.', seconds: 5.5, follow: [[0, 210]] },
        { title: 'The browser asks for it', text: 'The request carries a parameter called filename with the value 218.png.', seconds: 5.5, follow: [[0, 210], [1, 300], [3.2, 465]] },
        { title: 'The program builds a path', text: 'It knows its pictures are in /var/www/images/. It adds the name it received to the end.', seconds: 7, follow: [[0, 465]] },
        { title: 'The operating system finds the file', text: 'It starts at the root and goes through var, www and images until it reaches 218.png.', seconds: 7, follow: [[0, 465], [1.2, 690]] },
        { title: 'The contents are read', text: 'What comes back is a row of bytes. The program passes them on.', seconds: 5, follow: [[0, 690], [1, 600], [3, 465]] },
        { title: 'The response has a label', text: 'Content-Type: image/png tells the browser that these bytes are a picture, so it draws one.', seconds: 6.5, follow: [[0, 465], [1, 400], [3.2, 210]] }
    ],
    art: `
        <rect width="900" height="440" fill="#0b1226"/>
        <path d="M 270 190 H 370 M 560 232 H 640" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${art.laptop(30, 100, 225, 180, `
            <rect width="209" height="28" fill="#e2e8f0"/>
            <rect x="8" y="5" width="193" height="18" rx="9" fill="#ffffff" stroke="#94a3b8"/>
            <text x="20" y="18" font-size="13" fill="#0f172a">shop.example/218</text>
            <text x="14" y="52" font-size="15" font-weight="700" fill="#0f172a">Running Shoe</text>
            <rect data-k="slot" x="40" y="62" width="128" height="88" rx="6" fill="#f1f5f9" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 5"/>
            <text data-k="slotText" x="104" y="110" text-anchor="middle" font-size="13" fill="#475569">picture needed</text>
            <g transform="translate(104 106)">${picture('shown', 1.7)}</g>`)}
        <text x="142" y="322" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">Your browser</text>

        <rect x="370" y="80" width="190" height="300" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="465" y="106" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">The shop's program</text>
        <text x="384" y="146" font-size="14" fill="#94a3b8">filename</text>
        <rect x="384" y="154" width="162" height="32" rx="7" fill="#0f172a" stroke="#334155"/>
        <text data-k="got" x="396" y="175" font-size="15" font-weight="700" font-family="${MONO}" fill="#86efac"></text>
        <text x="384" y="216" font-size="14" fill="#94a3b8">its folder</text>
        <rect x="384" y="224" width="162" height="32" rx="7" fill="#0f172a" stroke="#334155"/>
        <text x="394" y="245" font-size="14.5" font-weight="700" font-family="${MONO}" fill="#fde68a">/var/www/images/</text>
        <text x="384" y="286" font-size="14" fill="#94a3b8">full path</text>
        <rect data-k="pathBox" x="384" y="294" width="162" height="54" rx="7" fill="#0f172a" stroke="#334155" stroke-width="2"/>
        <text data-k="full1" x="394" y="316" font-size="14.5" font-weight="700" font-family="${MONO}" fill="#fde68a"></text>
        <text data-k="full2" x="394" y="337" font-size="14.5" font-weight="700" font-family="${MONO}" fill="#86efac"></text>

        <rect x="640" y="60" width="235" height="345" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="757" y="86" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">The server's disk</text>
        ${[['d0', '/', 700, 124], ['d1', 'var', 715, 180], ['d2', 'www', 740, 236], ['d3', 'images', 765, 292]].map(([k, name, x, y]) => `<g transform="translate(${x} ${y})">${item(k, name)}</g>`).join('')}
        <g transform="translate(790 348)">${item('d4', '218.png', true)}</g>

        ${art.message('ask', '/image?filename=218.png', 206, '#0e7490')}
        ${art.message('open', 'open', 64, '#a16207')}
        ${picture('raw')}
        <g data-k="reply" opacity="0">
            <rect x="-78" y="-38" width="156" height="76" rx="10" fill="#065f46" stroke="#ffffff" stroke-opacity="0.5"/>
            <text y="-16" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff">image/png</text>
            <g transform="translate(0 14) scale(0.8)"><rect x="-34" y="-18" width="68" height="38" rx="6" fill="#ecfdf5"/><path d="M -22 12 V -8 Q -15 -3 -8 -6 Q -3 2 12 2 Q 22 4 22 12 Z" fill="#f97316"/></g>
        </g>`,
    update(c) {
        const blink = 0.55 + 0.45 * Math.sin(c.time() * 4);
        const drawn = c.p(5, 3.4, 4);
        c.show('slot', 1 - drawn);
        c.show('slotText', (1 - drawn) * (c.linear(1, 0, 0.1) > 0 ? 1 : blink));
        c.show('shown', drawn);
        c.fly('ask', 1, 0.5, 3.2, [[250, 190], [420, 190]]);
        c.type('got', '218.png', c.linear(1, 3.2, 4.2));
        c.type('full1', '/var/www/images/', c.linear(2, 1, 2.6));
        c.type('full2', '218.png', c.linear(2, 3.2, 4.4));
        c.attr('pathBox', 'stroke', c.linear(2, 4.4, 4.5) >= 1 ? '#22d3ee' : '#334155');
        c.fly('open', 3, 0.3, 1.8, [[500, 320], [650, 232]]);
        for (let i = 0; i < 5; i++) {
            c.show(`d${i}`, 1);
            highlight(c, `d${i}`, c.linear(3, 1.8 + i * 0.9, 1.9 + i * 0.9) >= 1, i === 4 ? '#64748b' : '#a16207');
        }
        c.fly('raw', 4, 0.6, 3.4, [[790, 348], [650, 232], APP]);
        c.fly('reply', 5, 0.4, 3.4, [[465, 190], LAP, [142, 206]]);
    }
};

// =====================================================================
// 4. Decoding in layers
// =====================================================================

const STATIONS = [130, 450, 770];
const CARD_Y = 215;

export const decodeScene = {
    label: 'Animation: a name with percent codes passes through programs that decode it. Decoded once, %2520 becomes %20. Decoded twice, it becomes a space.',
    width: 900,
    height: 380,
    steps: [
        { title: 'A name with a space', text: 'An address cannot contain a space, so it is sent as the code %20.', seconds: 5, follow: [[0, 210]] },
        { title: 'The web server decodes it', text: 'The code %20 turns back into a space. The program gets the real name.', seconds: 6, follow: [[0, 210], [1, 210], [2.6, 450]] },
        { title: 'What if the name really contains %20?', text: 'Then the percent sign needs a code of its own, %25. The name is sent as my%2520cat.png.', seconds: 6.5, follow: [[0, 450], [0.5, 210]] },
        { title: 'Decoded once', text: '%25 becomes a percent sign. The text now says %20, exactly as it was meant to.', seconds: 6, follow: [[0, 210], [0.6, 210], [2.4, 450]] },
        { title: 'Decoded a second time', text: 'If the next program decodes again, %20 becomes a space. It now has a different name from the one that was sent.', seconds: 7, follow: [[0, 450], [0.6, 450], [2.6, 690]] }
    ],
    art: `
        <rect width="900" height="380" fill="#0b1226"/>
        <path d="M 245 215 H 335 M 565 215 H 655" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${[['Sent by the browser', '#0e7490'], ['Web server', '#a16207'], ['Another program', '#7e22ce']].map(([name, color], i) => `
            <g data-k="st${i}">
                <rect x="${STATIONS[i] - 115}" y="80" width="230" height="220" rx="14" fill="#111c33" stroke="${color}" stroke-width="3"/>
                <text x="${STATIONS[i]}" y="112" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">${name}</text>
                <text data-k="job${i}" x="${STATIONS[i]}" y="136" text-anchor="middle" font-size="14" fill="#cbd5e1"></text>
            </g>`).join('')}
        <g data-k="card" opacity="0">
            <rect x="-98" y="-28" width="196" height="56" rx="10" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
            <text data-k="cardText" y="6" text-anchor="middle" font-size="18" font-weight="700" font-family="${MONO}" fill="#0f172a" xml:space="preserve"></text>
        </g>
        <g data-k="note" opacity="0">
            <rect data-k="noteBox" x="-104" y="-18" width="208" height="36" rx="9" fill="#065f46"/>
            <text data-k="noteText" y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff"></text>
        </g>`,
    update(c) {
        const second = c.linear(2, 0, 0.1) >= 1;
        const at1 = second ? c.p(3, 0.6, 2.2) : c.p(1, 0.6, 2.2);
        const at2 = c.p(4, 0.6, 2.2);
        const x = lerp(lerp(STATIONS[0], STATIONS[1], at1), STATIONS[2], at2);
        const flip = p => Math.abs(Math.cos(p * Math.PI));
        const d1 = second ? c.linear(3, 2.8, 3.8) : c.linear(1, 2.8, 3.8);
        const d2 = c.linear(4, 2.8, 3.8);
        const spin = d1 > 0 && d1 < 1 ? flip(d1) : d2 > 0 && d2 < 1 ? flip(d2) : 1;
        const coded = second ? (d2 > 0.5 ? 'my cat.png' : d1 > 0.5 ? 'my%20cat.png' : 'my%2520cat.png') : (d1 > 0.5 ? 'my cat.png' : 'my%20cat.png');
        c.text('cardText', coded);
        c.attr('card', 'transform', `translate(${x} ${CARD_Y}) scale(1 ${Math.max(0.05, spin)})`);
        c.show('card', second ? c.p(2, 0.2, 0.8) : c.p(0, 0.4, 1));
        c.text('job0', second ? 'the name my%20cat.png' : 'the name my cat.png');
        c.text('job1', 'decodes once');
        c.text('job2', 'decodes again');
        c.show('st2', lerp(0.25, 1, c.p(4, 0, 0.6)));
        const noteOn = second ? (d2 >= 1 ? c.p(4, 4, 4.5) : d1 >= 1 ? c.p(3, 4, 4.5) * (1 - c.p(4, 0, 0.4)) : 0) : c.p(1, 4, 4.5) * (1 - c.p(2, 0, 0.1));
        c.text('noteText', second && d2 >= 1 ? 'Not the name we sent' : 'The name we meant');
        c.attr('noteBox', 'fill', second && d2 >= 1 ? '#9f1239' : '#065f46');
        c.place('note', second && d2 >= 1 ? STATIONS[2] : STATIONS[1], 334);
        c.show('note', noteOn);
    }
};

// =====================================================================
// 5. Where text ends
// =====================================================================

const CELL = 50;
const CELLS_X = 123;
const cell = (row, i, y) => `
    <g data-k="${row}${i}" opacity="0">
        <rect data-k="${row}${i}Box" x="${CELLS_X + i * CELL}" y="${y}" width="${CELL - 6}" height="62" rx="8" fill="#1e293b" stroke="#475569" stroke-width="2"/>
        <text data-k="${row}${i}Char" x="${CELLS_X + i * CELL + 22}" y="${y + 30}" text-anchor="middle" font-size="20" font-weight="700" font-family="${MONO}" fill="#f8fafc"></text>
        <text data-k="${row}${i}Num" x="${CELLS_X + i * CELL + 22}" y="${y + 52}" text-anchor="middle" font-size="14" font-family="${MONO}" fill="#94a3b8"></text>
    </g>`;
const CODES = ch => (ch === '' ? 0 : ch.charCodeAt(0));

export const memoryScene = {
    label: 'Animation: the same bytes are read by a counting reader and by a reader that stops at a zero byte. With a zero in the middle, they read different text.',
    width: 640,
    height: 400,
    steps: [
        { title: 'Text is a row of bytes', text: 'Each character is stored as a number. C is 67, A is 65, T is 84.', seconds: 5 },
        { title: 'Reader one counts', text: 'It stores the length next to the text. Length 3 means: read three bytes, then stop.', seconds: 6 },
        { title: 'Reader two looks for a zero', text: 'It has no length. It reads until it meets a byte with the value 0.', seconds: 6.5 },
        { title: 'Now put a zero in the middle', text: 'The row holds CAT, a zero byte, and DOG. Its length is 7.', seconds: 6 },
        { title: 'The counting reader sees all seven', text: 'The zero is just one more byte to it.', seconds: 6 },
        { title: 'The other reader stops early', text: 'It meets the zero after CAT and reads no further. Same bytes, two different answers.', seconds: 7 }
    ],
    art: `
        <rect width="640" height="400" fill="#0b1226"/>
        ${[['a', 74, 'Counts the length', '#0e7490'], ['b', 262, 'Stops at zero', '#a16207']].map(([row, y, name, color]) => `
            <g data-k="${row}Label" opacity="0">
                <rect x="${CELLS_X}" y="${y - 56}" width="394" height="32" rx="8" fill="${color}"/>
                <text x="${CELLS_X + 14}" y="${y - 35}" font-size="16" font-weight="700" fill="#ffffff">${name}</text>
                <text data-k="${row}Sub" x="${CELLS_X + 380}" y="${y - 35}" text-anchor="end" font-size="14" fill="#f8fafc"></text>
            </g>
            ${Array.from({ length: 8 }, (_, i) => cell(row, i, y)).join('')}
            <text data-k="${row}Out" x="${CELLS_X}" y="${y + 88}" font-size="16" font-weight="700" fill="#86efac"></text>
            <path data-k="${row}Arrow" d="M 0 0 L -8 -13 H 8 Z" fill="#22d3ee" opacity="0"/>`).join('')}`,
    update(c) {
        const long = c.linear(3, 1, 1.1) >= 1;
        const word = long ? ['C', 'A', 'T', '', 'D', 'O', 'G'] : ['C', 'A', 'T'];
        c.show('aLabel', c.p(1, 0, 0.5));
        c.show('bLabel', c.p(2, 0, 0.5));
        c.text('aSub', `length ${word.length}`);
        c.text('bSub', 'no length stored');
        const readA = long ? c.linear(4, 0.8, 4.2) * 7 : c.linear(1, 1.4, 3.6) * 3;
        const readB = long ? c.linear(5, 1.2, 3.8) * 4 : c.linear(2, 1.6, 4.4) * 4;
        [['a', word, readA, 74], ['b', [...word, ''], readB, 262]].forEach(([row, text, read, y]) => {
            const begin = row === 'a' ? c.p(0, 0.3, 1) : c.p(2, 0.4, 1);
            for (let i = 0; i < 8; i++) {
                const has = i < text.length;
                const late = long && i >= 3 ? c.p(3, 1 + i * 0.25, 1.6 + i * 0.25) : 1;
                c.show(`${row}${i}`, has ? begin * late : 0);
                const ch = text[i] ?? '';
                const isZero = has && ch === '';
                c.text(`${row}${i}Char`, isZero ? '∅' : ch);
                c.text(`${row}${i}Num`, has ? String(CODES(ch)) : '');
                const limit = row === 'b' ? 3 : text.length;
                const isRead = i < read - 0.3 && i < limit;
                c.attr(`${row}${i}Box`, 'fill', isZero ? (i < read - 0.3 && row === 'b' ? '#9f1239' : '#4c1d24') : isRead ? '#065f46' : '#1e293b');
                c.attr(`${row}${i}Box`, 'stroke', isZero ? '#fb7185' : isRead ? '#34d399' : '#475569');
                if (isZero && isRead) c.attr(`${row}${i}Box`, 'fill', '#065f46');
            }
            const max = row === 'a' ? text.length : 4;
            c.show(`${row}Arrow`, read > 0 && read < max ? 1 : 0);
            c.place(`${row}Arrow`, CELLS_X + 22 + Math.min(read, max - 1) * CELL, y - 6);
            c.text(`${row}Out`, read >= max ? `Reads: ${row === 'a' ? (long ? 'CAT, zero, DOG' : 'CAT') : 'CAT'}` : '');
        });
    }
};
