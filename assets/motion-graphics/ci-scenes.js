/**
 * Scenes for the Command Injection background page.
 * Step-by-step ScenePlayer animations covering shells, chaining, redirection,
 * command substitution, and async DNS lookups.
 */
import { art, lerp } from './scene-player.js?v=20261201b';

const MONO = 'JetBrains Mono, monospace';

// =====================================================================
// 1. GUI click vs. Shell command
// =====================================================================

export const shellScene = {
    label: 'Animation: clicking a user icon in a graphical screen and typing whoami in a text shell ask the computer for the same information.',
    width: 820,
    height: 360,
    steps: [
        { title: 'Clicking an icon (GUI)', text: 'On a laptop or phone, you click pictures and menus to ask who is signed in.', seconds: 4.5, follow: [[0, 210]] },
        { title: 'Typing a command (Shell)', text: 'Servers have no screens, so programs type short orders like "whoami" into a shell.', seconds: 5, follow: [[0, 210], [1, 610]] },
        { title: 'The shell asks the operating system', text: 'The shell reads the word, starts the small whoami tool, and shows its answer.', seconds: 5.5, follow: [[0, 610]] }
    ],
    art: `
        <rect width="820" height="360" fill="#0b1226"/>
        <rect x="30" y="45" width="350" height="270" rx="14" fill="#111c33" stroke="#38bdf8" stroke-width="2"/>
        <text x="205" y="78" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">Desktop (GUI)</text>
        <rect x="65" y="102" width="280" height="175" rx="10" fill="#f8fafc"/>
        <circle cx="140" cy="186" r="30" fill="#0284c7"/>
        <text x="140" y="194" text-anchor="middle" font-size="22" font-weight="700" fill="#ffffff">M</text>
        <text x="242" y="182" text-anchor="middle" font-size="15" font-weight="700" fill="#0f172a">Account</text>
        <text data-k="guiOut" x="242" y="208" text-anchor="middle" font-size="15" font-weight="700" fill="#059669" opacity="0">maya</text>
        <g data-k="cursor" opacity="0"><path d="M 0 0 V 18 L 5 13 L 9 21 L 13 19 L 9 11 H 16 Z" fill="#0f172a" stroke="#ffffff" stroke-width="1.2"/></g>

        <rect x="440" y="45" width="350" height="270" rx="14" fill="#020617" stroke="#10b981" stroke-width="2"/>
        <text x="615" y="78" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">Shell (/bin/sh)</text>
        <rect x="466" y="102" width="298" height="175" rx="10" fill="#0f172a" stroke="#334155"/>
        <text x="484" y="142" font-size="16" font-weight="700" font-family="${MONO}" fill="#34d399">$ </text>
        <text data-k="cmd" x="506" y="142" font-size="16" font-weight="700" font-family="${MONO}" fill="#f8fafc"></text>
        <text data-k="termOut" x="484" y="178" font-size="16" font-weight="700" font-family="${MONO}" fill="#67e8f9" opacity="0">maya</text>
        <text data-k="sameNote" x="615" y="252" text-anchor="middle" font-size="13.5" font-weight="700" fill="#fde68a" opacity="0">Same answer — no mouse needed!</text>`,
    update(c) {
        c.show('cursor', c.p(0, 0.3, 0.8) * (1 - c.p(1, 0, 0.4)));
        c.place('cursor', lerp(250, 145, c.p(0, 0.5, 2)), lerp(240, 190, c.p(0, 0.5, 2)));
        c.show('guiOut', c.p(0, 2.3, 2.9));
        c.type('cmd', 'whoami', c.linear(1, 0.8, 3.2));
        c.show('termOut', c.p(2, 0.8, 1.4));
        c.show('sameNote', c.p(2, 2.2, 3));
    }
};

// =====================================================================
// 2. Chaining with ;, && and ||
// =====================================================================

export const chainScene = {
    label: 'Animation: when command 1 returns exit code 1 (failed), && stops while || and ; run command 2.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Command 1 succeeds (exit code 0)', text: 'First command succeeds and returns 0. Both && and ; move on to run command 2.', seconds: 6, follow: [[0, 230], [3, 620]] },
        { title: 'Now command 1 fails (exit code 1)', text: 'A missing input causes command 1 to exit with 1 instead of 0.', seconds: 5, follow: [[0, 230]] },
        { title: '&& stops when it sees failure', text: 'Because && means "only if the first succeeded", command 2 is skipped.', seconds: 5.5, follow: [[0, 480]] },
        { title: '|| runs when it sees failure', text: 'Because || means "only if the first failed", command 2 runs right away!', seconds: 6, follow: [[0, 620]] }
    ],
    art: `
        <rect width="860" height="380" fill="#0b1226"/>
        <rect x="44" y="112" width="220" height="156" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="154" y="146" text-anchor="middle" font-size="15.5" font-weight="700" fill="#e2e8f0">1. First Command</text>
        <rect data-k="exitBox" x="78" y="176" width="152" height="52" rx="10" fill="#065f46" stroke="#34d399" stroke-width="2"/>
        <text data-k="exitText" x="154" y="208" text-anchor="middle" font-size="16" font-weight="700" font-family="${MONO}" fill="#ffffff">exit = 0 ✓</text>

        <g data-k="gateAnd" opacity="1">
            <rect data-k="andBox" x="328" y="64" width="204" height="92" rx="12" fill="#111c33" stroke="#0e7490" stroke-width="2"/>
            <text x="430" y="96" text-anchor="middle" font-size="18" font-weight="700" font-family="${MONO}" fill="#67e8f9">&amp;&amp; (if 0)</text>
            <text data-k="andStatus" x="430" y="132" text-anchor="middle" font-size="14.5" font-weight="700" fill="#86efac"></text>
        </g>

        <g data-k="gateOr" opacity="1">
            <rect data-k="orBox" x="328" y="220" width="204" height="92" rx="12" fill="#111c33" stroke="#a16207" stroke-width="2"/>
            <text x="430" y="252" text-anchor="middle" font-size="18" font-weight="700" font-family="${MONO}" fill="#fde68a">|| (if not 0)</text>
            <text data-k="orStatus" x="430" y="288" text-anchor="middle" font-size="14.5" font-weight="700" fill="#cbd5e1"></text>
        </g>

        <rect data-k="cmd2Box" x="596" y="112" width="220" height="156" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="706" y="146" text-anchor="middle" font-size="15.5" font-weight="700" fill="#e2e8f0">2. Second Command</text>
        <text x="706" y="192" text-anchor="middle" font-size="16" font-weight="700" font-family="${MONO}" fill="#a7f3d0">echo hello</text>
        <text data-k="cmd2State" x="706" y="232" text-anchor="middle" font-size="15" font-weight="700" fill="#86efac"></text>`,
    update(c) {
        const failed = c.linear(1, 0.2, 0.4) >= 1;
        c.attr('exitBox', 'fill', failed ? '#9f1239' : '#065f46');
        c.attr('exitBox', 'stroke', failed ? '#fb7185' : '#34d399');
        c.text('exitText', failed ? 'exit = 1 ✕' : 'exit = 0 ✓');

        if (!failed) {
            const ran = c.linear(0, 2.2, 2.5) >= 1;
            c.text('andStatus', ran ? 'Runs cmd 2 ✓' : 'Checking...');
            c.attr('andBox', 'stroke', ran ? '#34d399' : '#0e7490');
            c.text('orStatus', 'Skipped');
            c.attr('orBox', 'stroke', '#334155');
            c.text('cmd2State', ran ? 'RAN via &&' : 'Waiting...');
            c.attr('cmd2Box', 'stroke', ran ? '#34d399' : '#475569');
        } else {
            const andDone = c.linear(2, 1.2, 1.6) >= 1;
            const orDone = c.linear(3, 1.2, 1.6) >= 1;
            c.text('andStatus', andDone ? 'STOPPED (saw 1)' : 'Checking...');
            c.attr('andBox', 'stroke', andDone ? '#fb7185' : '#0e7490');
            c.text('orStatus', orDone ? 'Runs cmd 2 ✓' : 'Waiting...');
            c.attr('orBox', 'stroke', orDone ? '#34d399' : '#a16207');
            c.text('cmd2State', orDone ? 'RAN via ||' : andDone ? 'Skipped by &&' : 'Waiting...');
            c.attr('cmd2Box', 'stroke', orDone ? '#34d399' : andDone ? '#fb7185' : '#475569');
        }
    }
};

// =====================================================================
// 3. Output Redirection: Screen vs /dev/null vs File (>)
// =====================================================================

export const redirectScene = {
    label: 'Animation: stdout goes to the screen by default, vanishes into /dev/null when discarded, or writes into a file when redirected with >.',
    width: 860,
    height: 380,
    steps: [
        { title: 'Normally, stdout prints on screen', text: 'A tool writes its output to stdout, and you read it on screen.', seconds: 5, follow: [[0, 240], [2, 620]] },
        { title: 'Silent apps throw stdout into /dev/null', text: 'If the app discards stdout, the text disappears and nothing reaches you.', seconds: 5.5, follow: [[0, 480], [2, 640]] },
        { title: 'The > symbol redirects stdout into a file', text: 'Adding "> notes.txt" sends the exact same text into a file on disk instead.', seconds: 6.5, follow: [[0, 620]] }
    ],
    art: `
        <rect width="860" height="380" fill="#0b1226"/>
        <rect x="44" y="132" width="210" height="116" rx="14" fill="#111c33" stroke="#0e7490" stroke-width="2.5"/>
        <text x="149" y="172" text-anchor="middle" font-size="16" font-weight="700" font-family="${MONO}" fill="#67e8f9">whoami</text>
        <text x="149" y="206" text-anchor="middle" font-size="14" fill="#cbd5e1">writes "maya" to stdout</text>

        <path d="M 254 190 H 390 L 530 78 M 390 190 H 530 M 390 190 L 530 302" fill="none" stroke="#334155" stroke-width="4" stroke-dasharray="7 7"/>

        ${[['Screen', 78, '#059669', 'maya'], ['/dev/null (discard)', 190, '#9f1239', '(vanished)'], ['notes.txt (> file)', 302, '#b45309', 'maya']].map(([name, y, color, _], i) => `
            <rect data-k="dest${i}" x="530" y="${y - 44}" width="286" height="88" rx="12" fill="#111c33" stroke="${color}" stroke-width="2"/>
            <text x="673" y="${y - 10}" text-anchor="middle" font-size="15.5" font-weight="700" fill="#e2e8f0">${name}</text>
            <text data-k="destTxt${i}" x="673" y="${y + 20}" text-anchor="middle" font-size="15" font-weight="700" font-family="${MONO}" fill="#86efac"></text>`).join('')}

        ${art.message('outCard', 'maya', 92, '#10b981', '#020617')}`,
    update(c) {
        c.show('outCard', 0);
        c.fly('outCard', 0, 0.8, 3.6, [[254, 190], [390, 190], [530, 78]]);
        c.text('destTxt0', c.linear(0, 3.6, 3.8) >= 1 ? 'Printed: maya' : '');
        c.attr('dest0', 'stroke-width', c.linear(0, 3.6, 3.8) >= 1 ? 3.5 : 2);

        c.fly('outCard', 1, 0.8, 3.6, [[254, 190], [530, 190]]);
        c.text('destTxt1', c.linear(1, 3.6, 3.8) >= 1 ? '(nothing saved)' : '');
        c.attr('dest1', 'stroke-width', c.linear(1, 3.6, 3.8) >= 1 ? 3.5 : 2);

        c.fly('outCard', 2, 0.8, 3.8, [[254, 190], [390, 190], [530, 302]]);
        c.text('destTxt2', c.linear(2, 3.8, 4) >= 1 ? 'Saved inside file: maya' : '');
        c.attr('dest2', 'stroke-width', c.linear(2, 3.8, 4) >= 1 ? 3.5 : 2);
    }
};

// =====================================================================
// 4. Command substitution $(...) runs first
// =====================================================================

export const subshellScene = {
    label: 'Animation: in echo Today is $(date), the shell runs $(date) first, replaces it with Tuesday, and then runs echo.',
    width: 820,
    height: 360,
    steps: [
        { title: 'The shell spots $(...)', text: 'Before running echo, the shell finds $(date) inside the command.', seconds: 5 },
        { title: '1. Inner command runs first', text: 'date runs in a subshell and answers "Tuesday".', seconds: 5 },
        { title: '2. Result replaces $(date)', text: 'The shell swaps $(date) out and pastes Tuesday straight into the line.', seconds: 5.5 },
        { title: '3. Outer command runs', text: 'Now echo sees "Today is Tuesday" and prints it cleanly.', seconds: 5 }
    ],
    art: `
        <rect width="820" height="360" fill="#0b1226"/>
        <rect x="60" y="62" width="700" height="82" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="95" y="111" font-size="22" font-weight="700" font-family="${MONO}" fill="#e2e8f0">echo Today is </text>
        <rect data-k="subBox" x="302" y="79" width="144" height="48" rx="10" fill="#4c1d95" stroke="#a855f7" stroke-width="2.5"/>
        <text data-k="subTxt" x="374" y="111" text-anchor="middle" font-size="21" font-weight="700" font-family="${MONO}" fill="#f5d0fe">$(date)</text>

        <g data-k="stepBox" opacity="0">
            <rect x="210" y="182" width="400" height="58" rx="12" fill="#064e3b" stroke="#34d399" stroke-width="2"/>
            <text x="410" y="218" text-anchor="middle" font-size="18" font-weight="700" font-family="${MONO}" fill="#ffffff">Subshell runs date ➔ Tuesday</text>
        </g>

        <g data-k="finalBox" opacity="0">
            <rect x="140" y="268" width="540" height="58" rx="12" fill="#0e7490" stroke="#22d3ee" stroke-width="2"/>
            <text x="410" y="304" text-anchor="middle" font-size="18" font-weight="700" font-family="${MONO}" fill="#ffffff">Output: Today is Tuesday</text>
        </g>`,
    update(c) {
        c.attr('subBox', 'stroke', c.linear(0, 1, 2) >= 1 ? '#22d3ee' : '#a855f7');
        c.show('stepBox', c.p(1, 0.5, 1.3));
        const swapped = c.linear(2, 1.5, 2) >= 1;
        c.text('subTxt', swapped ? 'Tuesday' : '$(date)');
        c.attr('subBox', 'fill', swapped ? '#065f46' : '#4c1d95');
        c.attr('subBox', 'stroke', swapped ? '#34d399' : '#22d3ee');
        c.show('finalBox', c.p(3, 0.8, 1.6));
    }
};

// =====================================================================
// 5. Async background worker + DNS lookup
// =====================================================================

export const dnsAsyncScene = {
    label: 'Animation: the web server replies 200 OK in 4 ms, while a background worker runs nslookup and sends a DNS query to the domain owner.',
    width: 880,
    height: 380,
    steps: [
        { title: 'Request arrives at the server', text: 'The browser sends a form. The server hands the slow job to a background worker.', seconds: 5, follow: [[0, 220], [2.4, 440]] },
        { title: 'The server replies in 4 ms!', text: 'Even before the worker finishes, the browser gets "200 OK" back right away.', seconds: 5.5, follow: [[0, 440], [2, 220]] },
        { title: 'Meanwhile, the background worker runs', text: 'If the worker runs nslookup helper.example, the server sends a DNS lookup out over UDP 53.', seconds: 6, follow: [[0, 440], [3, 680]] },
        { title: 'The domain owner sees the lookup', text: 'The DNS server logs the exact subdomain looked up, even though nothing came back over HTTP.', seconds: 5.5, follow: [[0, 680]] }
    ],
    art: `
        <rect width="880" height="380" fill="#0b1226"/>
        <path d="M 240 190 H 640" stroke="#334155" stroke-width="4" stroke-dasharray="8 8"/>

        <rect x="30" y="95" width="210" height="190" rx="14" fill="#111c33" stroke="#0e7490" stroke-width="2.5"/>
        <text x="135" y="130" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">Browser</text>
        <text data-k="brTxt" x="135" y="200" text-anchor="middle" font-size="14.5" font-weight="700" font-family="${MONO}" fill="#86efac"></text>

        <rect x="330" y="75" width="220" height="230" rx="14" fill="#111c33" stroke="#475569" stroke-width="2"/>
        <text x="440" y="108" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">Web Server</text>
        <rect x="352" y="128" width="176" height="58" rx="9" fill="#0f172a" stroke="#334155"/>
        <text x="440" y="162" text-anchor="middle" font-size="14" font-weight="700" fill="#cbd5e1">Fast HTTP Reply</text>
        <rect data-k="workerBox" x="352" y="206" width="176" height="72" rx="9" fill="#0f172a" stroke="#a16207" stroke-width="2"/>
        <text x="440" y="236" text-anchor="middle" font-size="14" font-weight="700" fill="#fde68a">Background Worker</text>
        <text data-k="workTxt" x="440" y="260" text-anchor="middle" font-size="13" font-family="${MONO}" fill="#cbd5e1"></text>

        <rect data-k="dnsBox" x="640" y="95" width="210" height="190" rx="14" fill="#111c33" stroke="#10b981" stroke-width="2.5"/>
        <text x="745" y="130" text-anchor="middle" font-size="16" font-weight="700" fill="#e2e8f0">DNS Log</text>
        <text data-k="dnsTxt" x="745" y="196" text-anchor="middle" font-size="13.5" font-weight="700" font-family="${MONO}" fill="#86efac"></text>

        ${art.message('msg1', 'Submit form', 120, '#0e7490')}
        ${art.message('msg2', '200 OK (4 ms)', 130, '#065f46')}
        ${art.message('msg3', 'DNS: helper.example', 166, '#b45309')}`,
    update(c) {
        c.fly('msg1', 0, 0.5, 3.2, [[180, 190], [420, 158]]);
        c.fly('msg2', 1, 0.6, 3.2, [[420, 158], [180, 190]]);
        c.text('brTxt', c.linear(1, 3.2, 3.5) >= 1 ? '200 OK (4 ms!)' : 'Sent form');

        c.text('workTxt', c.linear(2, 0.4, 1) >= 1 ? 'nslookup ...' : 'idle');
        c.attr('workerBox', 'stroke', c.linear(2, 0.4, 1) >= 1 ? '#22d3ee' : '#a16207');
        c.fly('msg3', 2, 1.5, 5, [[460, 242], [720, 190]]);
        c.text('dnsTxt', c.linear(3, 0.5, 0.8) >= 1 ? 'Logged: helper.example' : 'Listening...');
        c.attr('dnsBox', 'stroke', c.linear(3, 0.5, 0.8) >= 1 ? '#34d399' : '#10b981');
    }
};
