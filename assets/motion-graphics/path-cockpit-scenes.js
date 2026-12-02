/**
 * Step-by-step ScenePlayer motion graphics for the 6 Path Traversal cockpit labs.
 * Each scene uses harmless parallel examples so learners see the exact mechanism
 * without giving away the lab's winning payload.
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';
const FOLDER = '#fbbf24';

const item = (k, name, isFile = false) => {
    const w = Math.max(88, name.length * 9 + 46);
    const icon = isFile
        ? `<path d="M -6 -9 H 3 L 7 -5 V 9 H -6 Z" fill="#e2e8f0"/><path d="M 3 -9 V -5 H 7" fill="none" stroke="#64748b"/>`
        : `<path d="M -10 -7 H -3 L 0 -4 H 10 V 8 H -10 Z" fill="${FOLDER}"/>`;
    return `
        <g data-k="${k}" opacity="1">
            <rect data-k="${k}Box" x="${-w / 2}" y="-19" width="${w}" height="38" rx="8" fill="#1e293b" stroke="${isFile ? '#64748b' : '#a16207'}" stroke-width="2"/>
            <g transform="translate(${-w / 2 + 20} 0)">${icon}</g>
            <text x="14" y="5" text-anchor="middle" font-size="14" font-weight="700" font-family="${MONO}" fill="#f8fafc">${name}</text>
        </g>`;
};

const edge = ([x1, y1], [x2, y2]) =>
    `<path d="M ${x1} ${y1 + 19} V ${(y1 + y2) / 2} H ${x2} V ${y2 - 19}" fill="none" stroke="#334155" stroke-width="3"/>`;

const highlight = (c, k, isOn, base, fillOn = '#164e63', strokeOn = '#22d3ee') => {
    c.attr(`${k}Box`, 'stroke', isOn ? strokeOn : base);
    c.attr(`${k}Box`, 'stroke-width', isOn ? 3.5 : 2);
    c.attr(`${k}Box`, 'fill', isOn ? fillOn : '#1e293b');
};

const walker = `
    <g data-k="me" opacity="0">
        <path d="M 0 0 L -11 -16 A 12 12 0 1 1 11 -16 Z" fill="#22d3ee" stroke="#ffffff" stroke-width="2"/>
        <circle cy="-22" r="4.5" fill="#ffffff"/>
    </g>`;

// =====================================================================
// Lab 1: Direct gluing (no filter)
// =====================================================================

const L1_TREE = {
    root: { at: [670, 56], name: '/' },
    var: { at: [670, 128], name: 'var', parent: 'root' },
    www: { at: [670, 200], name: 'www', parent: 'var' },
    images: { at: [575, 278], name: 'images', parent: 'www' },
    html: { at: [765, 278], name: 'html', parent: 'www' },
    pic: { at: [575, 356], name: '218.png', isFile: true, parent: 'images' },
    page: { at: [765, 356], name: 'index.php', isFile: true, parent: 'html' }
};
const L1_WALK = ['images', 'www', 'html', 'page'];

export const lab1DirectJoinScene = {
    label: 'Animation: when an app glues user text directly onto its image folder, two dots let the computer step out of images and open files in another folder.',
    width: 880,
    height: 410,
    steps: [
        { title: 'Normally, you ask for a picture', text: 'The app expects a name like 218.png and glues it onto /var/www/images/.', seconds: 5, follow: [[0, 220], [3, 660]] },
        { title: 'What if the input contains ../?', text: 'Instead of a plain picture name, the request sends ../html/index.php.', seconds: 5, follow: [[0, 220]] },
        { title: 'The code glues it without checking', text: 'There is no check. The full string becomes /var/www/images/../html/index.php.', seconds: 5.5, follow: [[0, 240]] },
        { title: 'The disk follows the .. step out', text: 'Starting in images, .. climbs up to www, enters html, and reads index.php.', seconds: 7, follow: [[0, 660]] },
        { title: 'Anything the server can read is reachable', text: 'Once you know how many .. steps climb out, you can aim at other folders too.', seconds: 5, follow: [[0, 660]] }
    ],
    art: `
        <rect width="880" height="410" fill="#0b1226"/>
        <rect x="28" y="42" width="415" height="326" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="235" y="74" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">The app's code</text>
        <text x="50" y="114" font-size="14" fill="#94a3b8">Base folder</text>
        <rect x="50" y="122" width="370" height="36" rx="8" fill="#0f172a" stroke="#334155"/>
        <text x="64" y="145" font-size="15" font-weight="700" font-family="${MONO}" fill="#fde68a">/var/www/images/</text>

        <text x="50" y="188" font-size="14" fill="#94a3b8">User input (filename)</text>
        <rect x="50" y="196" width="370" height="36" rx="8" fill="#0f172a" stroke="#334155"/>
        <text data-k="inp" x="64" y="219" font-size="15" font-weight="700" font-family="${MONO}" fill="#67e8f9"></text>

        <text x="50" y="262" font-size="14" fill="#94a3b8">Glued together (no check)</text>
        <rect data-k="glueBox" x="50" y="270" width="370" height="72" rx="8" fill="#0f172a" stroke="#334155" stroke-width="2"/>
        <text data-k="glue1" x="64" y="298" font-size="15" font-weight="700" font-family="${MONO}" fill="#fde68a">/var/www/images/</text>
        <text data-k="glue2" x="64" y="324" font-size="15" font-weight="700" font-family="${MONO}" fill="#67e8f9"></text>

        <rect x="468" y="20" width="388" height="370" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        ${Object.values(L1_TREE).filter(n => n.parent).map(n => edge(L1_TREE[n.parent].at, n.at)).join('')}
        ${Object.entries(L1_TREE).map(([k, n]) => `<g transform="translate(${n.at[0]} ${n.at[1]})">${item(k, n.name, n.isFile)}</g>`).join('')}
        ${walker}`,
    update(c) {
        const isEsc = c.linear(1, 0, 0.1) >= 1;
        c.text('inp', isEsc ? '../html/index.php'.slice(0, Math.round(17 * c.linear(1, 0.5, 2.5))) : '218.png'.slice(0, Math.round(7 * c.linear(0, 0.4, 1.8))));
        c.type('glue2', isEsc ? '../html/index.php' : '218.png', isEsc ? c.linear(2, 0.6, 2.5) : c.linear(0, 1.8, 3));
        c.attr('glueBox', 'stroke', isEsc && c.linear(2, 2.5, 2.6) >= 1 ? '#fb7185' : '#334155');
        c.attr('glue2', 'fill', isEsc ? '#fda4af' : '#67e8f9');

        let pos = L1_TREE.images.at;
        let here = isEsc ? 'images' : (c.linear(0, 3.2, 4) >= 1 ? 'pic' : null);
        if (!isEsc && c.linear(0, 2.8, 4) > 0) {
            const p = c.p(0, 2.8, 4);
            pos = [L1_TREE.images.at[0], lerp(L1_TREE.images.at[1], L1_TREE.pic.at[1], p)];
        } else if (isEsc) {
            for (let i = 1; i < L1_WALK.length; i++) {
                const p = c.p(3, 0.8 + (i - 1) * 1.8, 2.2 + (i - 1) * 1.8);
                pos = [lerp(pos[0], L1_TREE[L1_WALK[i]].at[0], p), lerp(pos[1], L1_TREE[L1_WALK[i]].at[1], p)];
                if (c.linear(3, 2.1 + (i - 1) * 1.8, 2.2 + (i - 1) * 1.8) >= 1) here = L1_WALK[i];
            }
        }
        c.show('me', isEsc ? c.p(3, 0.2, 0.6) : c.p(0, 2.6, 3));
        c.place('me', pos[0] - 48, pos[1] - 12, 0.65);
        Object.entries(L1_TREE).forEach(([k, n]) => {
            highlight(c, k, here === k, n.isFile ? '#64748b' : '#a16207', isEsc ? '#4c0519' : '#064e3b', isEsc ? '#fb7185' : '#34d399');
        });
    }
};

// =====================================================================
// Lab 2: Blocking ../, leaving absolute leading / open
// =====================================================================

export const lab2AbsoluteBypassScene = {
    label: 'Animation: blocking two dots turns back relative paths, but a path starting with a slash skips the block and tells path.resolve to drop the base folder.',
    width: 880,
    height: 400,
    steps: [
        { title: 'The guard blocks ../', text: 'An input like ../html/index.php contains ../, so the guard rejects it with 403.', seconds: 5.5, follow: [[0, 220], [2, 420]] },
        { title: 'Now try starting with a slash /', text: 'An absolute path like /var/www/html/index.php has no ../ in it at all.', seconds: 5.5, follow: [[0, 220], [3, 420]] },
        { title: 'The guard lets it straight through', text: 'The filter only checked for ../, so it waves the leading slash right past.', seconds: 5, follow: [[0, 440]] },
        { title: 'path.resolve drops the base folder', text: 'When the second part starts with /, path.resolve throws away /var/www/images/ and starts at the root /.', seconds: 7, follow: [[0, 650]] }
    ],
    art: `
        <rect width="880" height="400" fill="#0b1226"/>
        <path d="M 210 200 H 670" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>

        <rect x="28" y="100" width="190" height="200" rx="14" fill="#111c33" stroke="#0e7490" stroke-width="2.5"/>
        <text x="123" y="132" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">Your request</text>
        <text data-k="reqLabel" x="123" y="210" text-anchor="middle" font-size="13.5" font-weight="700" font-family="${MONO}" fill="#67e8f9"></text>

        <rect data-k="guardBox" x="285" y="80" width="210" height="240" rx="14" fill="#111c33" stroke="#a16207" stroke-width="2.5"/>
        <text x="390" y="114" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">Filter check</text>
        <text x="390" y="140" text-anchor="middle" font-size="13.5" font-family="${MONO}" fill="#fde68a">includes("../") ?</text>
        <g data-k="guardBadge" opacity="0">
            <rect data-k="guardBadgeBox" x="315" y="245" width="150" height="38" rx="9" fill="#9f1239"/>
            <text data-k="guardBadgeText" x="390" y="270" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff"></text>
        </g>

        <rect x="555" y="65" width="295" height="270" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="702" y="96" text-anchor="middle" font-size="15" font-weight="700" fill="#e2e8f0">path.resolve(base, input)</text>
        <text x="575" y="136" font-size="13" fill="#94a3b8">Base folder</text>
        <rect x="575" y="144" width="255" height="34" rx="7" fill="#0f172a" stroke="#334155"/>
        <text data-k="baseTxt" x="587" y="166" font-size="14" font-family="${MONO}" fill="#fde68a">/var/www/images/</text>
        <path data-k="strike" d="M 583 161 H 740" stroke="#fb7185" stroke-width="3" opacity="0"/>

        <text x="575" y="208" font-size="13" fill="#94a3b8">Resulting path</text>
        <rect data-k="resBox" x="575" y="216" width="255" height="44" rx="7" fill="#0f172a" stroke="#334155" stroke-width="2"/>
        <text data-k="resTxt" x="587" y="243" font-size="13.5" font-weight="700" font-family="${MONO}" fill="#86efac"></text>
        <text data-k="rootNote" x="702" y="295" text-anchor="middle" font-size="13.5" font-weight="700" fill="#fda4af" opacity="0">Starts at / — base dropped!</text>

        <g data-k="pkt" opacity="0">
            <rect x="-106" y="-17" width="212" height="34" rx="9" fill="#0e7490" stroke="#ffffff" stroke-opacity="0.5"/>
            <text data-k="pktText" y="5" text-anchor="middle" font-size="13.5" font-weight="700" font-family="${MONO}" fill="#ffffff"></text>
        </g>`,
    update(c) {
        const phase2 = c.linear(1, 0, 0.1) >= 1;
        const text = phase2 ? '/var/www/html/index.php' : '../html/index.php';
        c.text('reqLabel', phase2 ? '/var/www/html/...' : '../html/index.php');
        c.text('pktText', text);
        c.attr('pkt', 'opacity', 0);

        if (!phase2) {
            const move = c.p(0, 0.8, 3);
            c.place('pkt', lerp(123, 390, move), 200);
            c.show('pkt', c.p(0, 0.3, 0.7));
            const blocked = c.p(0, 3.2, 3.8);
            c.show('guardBadge', blocked);
            c.attr('guardBadgeBox', 'fill', '#9f1239');
            c.text('guardBadgeText', '403 BLOCKED');
            c.attr('guardBox', 'stroke', blocked > 0.5 ? '#fb7185' : '#a16207');
            c.show('strike', 0);
            c.text('resTxt', '');
            c.show('rootNote', 0);
        } else {
            const p1 = c.p(1, 0.8, 3);
            const p2 = c.p(2, 1.5, 4);
            const x = p2 > 0 ? lerp(390, 702, p2) : lerp(123, 390, p1);
            c.place('pkt', x, 200);
            c.show('pkt', c.p(1, 0.3, 0.7) * (1 - c.p(2, 3.8, 4.3)));

            const passed = c.p(2, 0.3, 0.8);
            c.show('guardBadge', passed);
            c.attr('guardBadgeBox', 'fill', '#065f46');
            c.text('guardBadgeText', 'PASSED (No ../)');
            c.attr('guardBox', 'stroke', passed > 0.5 ? '#34d399' : '#a16207');

            const dropped = c.p(3, 1, 2);
            c.show('strike', dropped);
            c.attr('baseTxt', 'opacity', lerp(1, 0.35, dropped));
            c.type('resTxt', '/var/www/html/index.php', c.linear(3, 2.2, 4.2));
            c.attr('resBox', 'stroke', c.linear(3, 4.2, 4.3) >= 1 ? '#fb7185' : '#334155');
            c.show('rootNote', c.p(3, 4.2, 4.8));
        }
    }
};

// =====================================================================
// Lab 3: Single-pass strip (....// -> ../)
// =====================================================================

const L3_CHARS = ['.', '.', '.', '.', '/', '/'];
const L3_X = 275;
const L3_STEP = 56;

export const lab3SinglePassStripScene = {
    label: 'Animation: str_replace removes the middle ../ once, and the outer characters slide together to form a brand-new ../.',
    width: 860,
    height: 390,
    steps: [
        { title: 'Normal ../ gets erased', text: 'The function str_replace("../", "") removes every ../ it finds in one pass.', seconds: 4.5 },
        { title: 'Now send nested characters: ....//', text: 'Four dots followed by two slashes enter the shredder.', seconds: 4.5 },
        { title: 'It cuts the middle ../ out', text: 'Reading left to right, it finds ../ right in the middle and drops those three characters.', seconds: 5.5 },
        { title: 'The outer pieces snap together', text: 'What stays behind is .. on the left and / on the right. Together they make a brand-new ../!', seconds: 6 },
        { title: 'One pass means it never looks back', text: 'The shredder stops after one sweep, passing ../ straight to the disk.', seconds: 5 }
    ],
    art: `
        <rect width="860" height="390" fill="#0b1226"/>
        <rect x="85" y="42" width="690" height="290" rx="16" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="430" y="78" text-anchor="middle" font-size="16" font-weight="700" font-family="${MONO}" fill="#fde68a">str_replace("../", "", input)</text>

        <g data-k="plainGroup">
            <rect x="330" y="135" width="200" height="60" rx="10" fill="#1e293b" stroke="#fb7185" stroke-width="2"/>
            <text data-k="plainTxt" x="430" y="172" text-anchor="middle" font-size="22" font-weight="700" font-family="${MONO}" fill="#fda4af">../ ➔ (empty)</text>
        </g>

        ${L3_CHARS.map((ch, i) => `
            <g data-k="c${i}" opacity="0">
                <rect data-k="c${i}Box" x="-23" y="-28" width="46" height="56" rx="8" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
                <text y="8" text-anchor="middle" font-size="26" font-weight="700" font-family="${MONO}" fill="#f8fafc">${ch}</text>
            </g>`).join('')}

        <rect data-k="cutZone" x="361" y="122" width="166" height="72" rx="10" fill="none" stroke="#fb7185" stroke-width="3" stroke-dasharray="6 4" opacity="0"/>
        <g data-k="resultTag" opacity="0">
            <rect x="275" y="254" width="310" height="44" rx="10" fill="#9f1239" stroke="#fb7185" stroke-width="2"/>
            <text x="430" y="282" text-anchor="middle" font-size="16" font-weight="700" font-family="${MONO}" fill="#ffffff">Output: ../ (Still traverses!)</text>
        </g>`,
    update(c) {
        const plainOff = c.p(1, 0, 0.3);
        c.show('plainGroup', 1 - plainOff);
        c.text('plainTxt', c.linear(0, 1.5, 3) >= 1 ? '../ ➔ "" (erased)' : '../');

        const enter = c.p(1, 0.3, 1.2);
        const drop = c.p(2, 2.2, 4.2);
        const snap = c.p(3, 0.6, 2.8);

        // Final positions for remaining tiles 0 (.), 1 (.), 5 (/) centered around x=430
        const endX = { 0: 374, 1: 430, 5: 486 };

        L3_CHARS.forEach((_, i) => {
            const startX = L3_X + i * L3_STEP;
            const isMiddle = i >= 2 && i <= 4;
            const x = isMiddle ? startX : lerp(startX, endX[i], snap);
            const y = isMiddle ? lerp(158, 255, drop) : 158;
            const op = isMiddle ? enter * (1 - drop) : enter;
            c.place(`c${i}`, x, y);
            c.show(`c${i}`, op);

            if (isMiddle && c.linear(2, 0.5, 2.2) > 0) {
                c.attr(`c${i}Box`, 'stroke', '#fb7185');
                c.attr(`c${i}Box`, 'fill', '#4c0519');
            } else if (!isMiddle && snap >= 0.95) {
                c.attr(`c${i}Box`, 'stroke', '#34d399');
                c.attr(`c${i}Box`, 'fill', '#064e3b');
            } else {
                c.attr(`c${i}Box`, 'stroke', '#64748b');
                c.attr(`c${i}Box`, 'fill', '#1e293b');
            }
        });

        c.show('cutZone', c.p(2, 0.5, 1.2) * (1 - c.p(2, 3.6, 4.2)));
        c.show('resultTag', c.p(4, 0.3, 1));
    }
};

// =====================================================================
// Lab 4: Double URL-decode across proxy + app
// =====================================================================

const L4_STATIONS = [140, 450, 760];

export const lab4DoubleDecodeScene = {
    label: 'Animation: a front guard decodes once and blocks ../, but if you send %252e%252e%252f, Pass 1 yields %2e%2e%2f and Pass 2 in the app turns it back into ../.',
    width: 900,
    height: 390,
    steps: [
        { title: 'Single-encoded %2e%2e%2f leaves the browser', text: 'Here %2e means a dot and %2f means a slash.', seconds: 5, follow: [[0, 220]] },
        { title: 'Pass 1 at the front guard catches it', text: 'The front server decodes once, sees ../, and immediately returns 403 Blocked.', seconds: 5.5, follow: [[0, 450]] },
        { title: 'Now encode the % signs as %25', text: 'Sending %252e%252e%252f hides the codes inside another layer.', seconds: 5.5, follow: [[0, 220]] },
        { title: 'Pass 1 sees only %2e%2e%2f — harmless!', text: 'The guard decodes %25 to %, finds no literal ../, and lets it through.', seconds: 6, follow: [[0, 450]] },
        { title: 'Pass 2 in the app turns it into ../', text: 'The sleepy backend decodes a second time, restoring live ../ right before reading the disk.', seconds: 6.5, follow: [[0, 690]] }
    ],
    art: `
        <rect width="900" height="390" fill="#0b1226"/>
        <path d="M 255 215 H 335 M 565 215 H 645" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>
        ${[['Browser', '#0e7490', 'sends request'], ['Front Guard', '#a16207', 'decodes 1x & checks'], ['App Code', '#7e22ce', 'decodes 2x & opens']].map(([name, color, sub], i) => `
            <g>
                <rect data-k="st${i}Box" x="${L4_STATIONS[i] - 115}" y="78" width="230" height="225" rx="14" fill="#111c33" stroke="${color}" stroke-width="3"/>
                <text x="${L4_STATIONS[i]}" y="110" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">${name}</text>
                <text x="${L4_STATIONS[i]}" y="134" text-anchor="middle" font-size="13.5" fill="#cbd5e1">${sub}</text>
            </g>`).join('')}
        <g data-k="card" opacity="0">
            <rect x="-104" y="-28" width="208" height="56" rx="10" fill="#f8fafc" stroke="#94a3b8" stroke-width="2"/>
            <text data-k="cardText" y="6" text-anchor="middle" font-size="15.5" font-weight="700" font-family="${MONO}" fill="#0f172a"></text>
        </g>
        <g data-k="badge" opacity="0">
            <rect data-k="badgeBox" x="-95" y="-18" width="190" height="36" rx="9" fill="#9f1239"/>
            <text data-k="badgeText" y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#ffffff"></text>
        </g>`,
    update(c) {
        const second = c.linear(2, 0, 0.1) >= 1;
        const flip = p => Math.abs(Math.cos(p * Math.PI));
        if (!second) {
            const x = lerp(L4_STATIONS[0], L4_STATIONS[1], c.p(1, 0.2, 2));
            const d1 = c.linear(1, 2.2, 3.2);
            const spin = d1 > 0 && d1 < 1 ? flip(d1) : 1;
            c.text('cardText', d1 > 0.5 ? '../' : '%2e%2e%2f');
            c.attr('card', 'transform', `translate(${x} 215) scale(1 ${Math.max(0.05, spin)})`);
            c.show('card', c.p(0, 0.4, 1));
            c.show('badge', c.p(1, 3.6, 4.2));
            c.place('badge', L4_STATIONS[1], 334);
            c.attr('badgeBox', 'fill', '#9f1239');
            c.text('badgeText', '403 BLOCKED');
        } else {
            const at1 = c.p(3, 0.3, 2);
            const at2 = c.p(4, 0.3, 2);
            const x = lerp(lerp(L4_STATIONS[0], L4_STATIONS[1], at1), L4_STATIONS[2], at2);
            const d1 = c.linear(3, 2.3, 3.3);
            const d2 = c.linear(4, 2.3, 3.3);
            const spin = d1 > 0 && d1 < 1 ? flip(d1) : d2 > 0 && d2 < 1 ? flip(d2) : 1;
            c.text('cardText', d2 > 0.5 ? '../' : d1 > 0.5 ? '%2e%2e%2f' : '%252e%252e%252f');
            c.attr('card', 'transform', `translate(${x} 215) scale(1 ${Math.max(0.05, spin)})`);
            c.show('card', c.p(2, 0.3, 0.9));

            const showB1 = d1 >= 1 && at2 < 0.1;
            const showB2 = d2 >= 1;
            c.show('badge', showB1 ? c.p(3, 3.5, 4) : showB2 ? c.p(4, 3.5, 4) : 0);
            c.place('badge', showB2 ? L4_STATIONS[2] : L4_STATIONS[1], 334);
            c.attr('badgeBox', 'fill', showB2 ? '#9f1239' : '#065f46');
            c.text('badgeText', showB2 ? 'Restored: ../' : 'Guard Passed!');
        }
    }
};

// =====================================================================
// Lab 5: Prefix check before resolving ..
// =====================================================================

export const lab5PrefixCheckScene = {
    label: 'Animation: the bouncer checks only the front of the path for /var/www/images/, waves it inside, and ignores the .. steps that walk straight back out.',
    width: 900,
    height: 410,
    steps: [
        { title: 'The server requires the full prefix', text: 'Input must start with /var/www/images/ or it is turned away.', seconds: 4.5, follow: [[0, 230]] },
        { title: 'The bouncer inspects only the front', text: 'startsWith("/var/www/images/") reads the first 16 characters and says "Looks good!"', seconds: 6, follow: [[0, 360]] },
        { title: 'Everything after the prefix is ignored', text: 'The tail ../html/index.php walks right past the bouncer untouched.', seconds: 5.5, follow: [[0, 460]] },
        { title: 'The disk enters images... then climbs out!', text: 'The OS enters images, hits .., steps back out to www, and opens html/index.php.', seconds: 6.5, follow: [[0, 680]] }
    ],
    art: `
        <rect width="900" height="410" fill="#0b1226"/>
        <rect x="28" y="42" width="440" height="326" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="248" y="74" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">Bouncer check (before tidying ..)</text>

        <rect x="46" y="106" width="404" height="58" rx="10" fill="#0f172a" stroke="#334155"/>
        <rect data-k="frontBox" x="54" y="114" width="182" height="42" rx="6" fill="#064e3b" stroke="#34d399" stroke-width="2"/>
        <text x="145" y="140" text-anchor="middle" font-size="14" font-weight="700" font-family="${MONO}" fill="#a7f3d0">/var/www/images/</text>
        <rect data-k="tailBox" x="242" y="114" width="200" height="42" rx="6" fill="#4c0519" stroke="#fb7185" stroke-width="2"/>
        <text x="342" y="140" text-anchor="middle" font-size="14" font-weight="700" font-family="${MONO}" fill="#fda4af">../html/index.php</text>

        <g data-k="lens" opacity="0">
            <rect x="48" y="98" width="194" height="74" rx="10" fill="none" stroke="#22d3ee" stroke-width="3.5"/>
            <text x="145" y="194" text-anchor="middle" font-size="13.5" font-weight="700" fill="#22d3ee">Only looks here!</text>
        </g>

        <g data-k="passTag" opacity="0">
            <rect x="115" y="232" width="266" height="44" rx="10" fill="#065f46" stroke="#34d399" stroke-width="2"/>
            <text x="248" y="260" text-anchor="middle" font-size="15" font-weight="700" fill="#ffffff">Prefix OK — Come on in!</text>
        </g>

        <rect x="492" y="20" width="384" height="370" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        ${Object.values(L1_TREE).filter(n => n.parent).map(n => edge(L1_TREE[n.parent].at, n.at)).join('')}
        ${Object.entries(L1_TREE).map(([k, n]) => `<g transform="translate(${n.at[0] + 15} ${n.at[1]})">${item(k, n.name, n.isFile)}</g>`).join('')}
        ${walker}`,
    update(c) {
        c.show('lens', c.p(1, 0.3, 1) * (1 - c.p(3, 0, 0.4)));
        c.show('passTag', c.p(1, 2.5, 3.2));
        c.attr('tailBox', 'opacity', lerp(1, 0.35, c.p(1, 0.5, 1.2) * (1 - c.p(2, 0.3, 1))));

        let pos = [L1_TREE.images.at[0] + 15, L1_TREE.images.at[1]];
        let here = null;
        if (c.linear(3, 0, 0.1) >= 1) here = 'images';
        for (let i = 1; i < L1_WALK.length; i++) {
            const p = c.p(3, 0.8 + (i - 1) * 1.6, 2 + (i - 1) * 1.6);
            const dest = [L1_TREE[L1_WALK[i]].at[0] + 15, L1_TREE[L1_WALK[i]].at[1]];
            pos = [lerp(pos[0], dest[0], p), lerp(pos[1], dest[1], p)];
            if (c.linear(3, 1.9 + (i - 1) * 1.6, 2 + (i - 1) * 1.6) >= 1) here = L1_WALK[i];
        }
        c.show('me', c.p(3, 0.2, 0.6));
        c.place('me', pos[0] - 48, pos[1] - 12, 0.65);
        Object.entries(L1_TREE).forEach(([k, n]) => {
            highlight(c, k, here === k, n.isFile ? '#64748b' : '#a16207', '#4c0519', '#fb7185');
        });
    }
};

// =====================================================================
// Lab 6: Null byte (%00) vs extension check
// =====================================================================

const L6_BYTES = ['h', 'o', 's', 't', 's', '', '.', 'p', 'n', 'g'];
const L6_CELL = 52;
const L6_X = 100;

export const lab6NullByteScene = {
    label: 'Animation: the extension check looks at the tail (.png) and approves, while the C file opener scans from the left and stops at the zero byte, opening hosts.',
    width: 720,
    height: 410,
    steps: [
        { title: 'Put a zero byte before .png', text: 'When %00 is URL-decoded, it becomes a 0 byte sitting between "hosts" and ".png".', seconds: 5 },
        { title: '1. The app checks the ending', text: 'ends_with(".png") looks at the last four cells. They say .png — so it approves!', seconds: 6 },
        { title: '2. The OS opener reads from the start', text: 'The C function fopen() has no length count. It reads byte by byte until it meets a 0.', seconds: 6.5 },
        { title: 'It stops early at the zero byte', text: 'It never reaches .png! It opens "hosts" while the guard thinks it approved a picture.', seconds: 6.5 }
    ],
    art: `
        <rect width="720" height="410" fill="#0b1226"/>
        <rect x="64" y="42" width="592" height="36" rx="8" fill="#0e7490"/>
        <text x="80" y="66" font-size="15.5" font-weight="700" fill="#ffffff">Step 1: App checks the tail — ends_with(".png")</text>

        <rect x="64" y="218" width="592" height="36" rx="8" fill="#a16207"/>
        <text x="80" y="242" font-size="15.5" font-weight="700" fill="#ffffff">Step 2: C fopen() reads from start — stops at 0</text>

        ${['top', 'bot'].map((row, r) => {
            const y = r === 0 ? 96 : 272;
            return L6_BYTES.map((ch, i) => `
                <g data-k="${row}${i}">
                    <rect data-k="${row}${i}Box" x="${L6_X + i * L6_CELL}" y="${y}" width="${L6_CELL - 6}" height="62" rx="8" fill="#1e293b" stroke="#475569" stroke-width="2"/>
                    <text x="${L6_X + i * L6_CELL + 23}" y="${y + 30}" text-anchor="middle" font-size="20" font-weight="700" font-family="${MONO}" fill="#f8fafc">${ch === '' ? '∅' : ch}</text>
                    <text x="${L6_X + i * L6_CELL + 23}" y="${y + 52}" text-anchor="middle" font-size="13" font-family="${MONO}" fill="#94a3b8">${ch === '' ? 0 : ch.charCodeAt(0)}</text>
                </g>`).join('') + `<path data-k="${row}Arrow" d="M 0 0 L -8 -13 H 8 Z" fill="#22d3ee" opacity="0"/>
                <text data-k="${row}Out" x="100" y="${y + 88}" font-size="15.5" font-weight="700" fill="#86efac"></text>`;
        }).join('')}`,
    update(c) {
        const tailHighlight = c.p(1, 1, 2.5);
        L6_BYTES.forEach((ch, i) => {
            const isZero = ch === '';
            const isTail = i >= 6;
            c.attr(`top${i}Box`, 'fill', isZero ? '#4c1d24' : (isTail && tailHighlight > 0.5 ? '#065f46' : '#1e293b'));
            c.attr(`top${i}Box`, 'stroke', isZero ? '#fb7185' : (isTail && tailHighlight > 0.5 ? '#34d399' : '#475569'));
        });
        c.show('topArrow', c.p(1, 0.5, 1) * (1 - c.p(1, 4.5, 5)));
        c.place('topArrow', L6_X + 23 + lerp(6, 9, c.p(1, 1, 3.2)) * L6_CELL, 90);
        c.text('topOut', c.linear(1, 3.3, 3.4) >= 1 ? 'Check PASSED: ends with ".png"' : '');

        const read = c.linear(2, 1.5, 5.5) * 6;
        L6_BYTES.forEach((ch, i) => {
            const isZero = ch === '';
            const isRead = i < 5 && i < read - 0.2;
            const hitZero = isZero && read >= 5.6;
            c.attr(`bot${i}Box`, 'fill', hitZero ? '#9f1239' : isZero ? '#4c1d24' : isRead ? '#065f46' : '#1e293b');
            c.attr(`bot${i}Box`, 'stroke', isZero ? '#fb7185' : isRead ? '#34d399' : '#475569');
        });
        c.show('botArrow', read > 0 && c.linear(3, 4.5, 5) < 1 ? 1 : 0);
        c.place('botArrow', L6_X + 23 + Math.min(read, 5) * L6_CELL, 266);
        c.text('botOut', c.linear(3, 0.5, 0.6) >= 1 ? 'C stops at 0 ➔ Opens: "hosts" (ignored .png!)' : '');
        c.attr('botOut', 'fill', '#fda4af');
    }
};
