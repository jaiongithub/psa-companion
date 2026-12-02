/**
 * Simulators for the Command Injection background page.
 * Safe, deterministic in-browser models of shells, operators, redirection,
 * subshells, background queues, and DNS lookups.
 */
import { escapeHtml, wait, collectUi, simBox, panel, storyBox, button, PRIMARY, ChoiceRow, Switch, PartExplorer } from '../web-fundamentals/sim-kit.js?v=20261201c';

const PRESET_CMDS = {
    whoami: ['whoami', 'maya'],
    pwd: ['pwd', '/home/maya'],
    ls: ['ls', 'notes.txt   photos/   report.pdf'],
    'cat notes.txt': ['cat notes.txt', 'Call Sam at 4pm\nBuy train ticket'],
    id: ['id', 'uid=1000(maya) gid=1000(maya) groups=1000(maya)']
};

// =====================================================================
// 1. Everyday shell commands
// =====================================================================

export class ShellIntroSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2">${Object.keys(PRESET_CMDS).map(cmd => button(`data-cmd="${escapeHtml(cmd)}"`, escapeHtml(cmd))).join('')}</div>
            ${panel('Terminal', '<pre data-ui="term" class="text-sm font-mono text-emerald-300 min-h-[8rem] whitespace-pre-wrap"></pre>')}
            ${storyBox('Pick any command above to see what a shell prints.')}`);
        this.ui = collectUi(host);
        this.ui.term.textContent = '$ _';
        host.querySelectorAll('[data-cmd]').forEach(btn => {
            btn.onclick = () => {
                const [cmd, out] = PRESET_CMDS[btn.dataset.cmd];
                this.ui.term.textContent = `$ ${cmd}\n${out}\n$ _`;
                this.ui.story.textContent = `The shell ran "${cmd}" and printed the result right below your line.`;
            };
        });
    }
}

// =====================================================================
// 2. Program, options, and arguments
// =====================================================================

const ARG_PRESETS = {
    ping: [
        { text: 'ping', name: 'Program', what: 'The tool to start.', color: '#67e8f9' },
        { text: '-c 3', name: 'Option (flag)', what: 'Tell ping to send 3 test packets and stop instead of running forever.', color: '#fcd34d' },
        { text: '127.0.0.1', name: 'Argument', what: 'Which computer to test (127.0.0.1 means this server itself).', color: '#86efac' }
    ],
    cat: [
        { text: 'cat', name: 'Program', what: 'Reads a file and prints its contents.', color: '#67e8f9' },
        { text: '"my notes.txt"', name: 'Quoted argument', what: 'Quotes keep "my notes.txt" together as one single file name even though it has a space.', color: '#86efac' }
    ],
    mail: [
        { text: 'mail', name: 'Program', what: 'Sends an email message.', color: '#67e8f9' },
        { text: '-s "Feedback"', name: 'Option + value', what: '-s sets the email subject.', color: '#fcd34d' },
        { text: '-r maya@example.com', name: 'Option + value', what: '-r sets the sender address.', color: '#fcd34d' },
        { text: 'support@shop.example', name: 'Argument', what: 'The recipient address.', color: '#86efac' }
    ]
};

export class ArgSplitterSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2" data-ui="pick"></div>
            <div data-ui="parts"></div>`);
        this.ui = collectUi(host);
        const explorer = new PartExplorer(this.ui.parts, ARG_PRESETS.ping);
        new ChoiceRow(this.ui.pick, [['ping', 'ping -c 3 127.0.0.1'], ['cat', 'cat "my notes.txt"'], ['mail', 'mail -s "Feedback" ...']], 'ping', val => {
            explorer.setParts(ARG_PRESETS[val]);
        });
    }
}

// =====================================================================
// 3. Shell string vs. direct argument list
// =====================================================================

const CALLER_EXAMPLES = ['127.0.0.1', '127.0.0.1; date', '127.0.0.1 | echo hi'];

export class CallerModeSim {
    constructor(host) {
        this.mode = 'shell';
        this.value = CALLER_EXAMPLES[1];
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2" data-ui="mode"></div>
            <div class="flex flex-wrap gap-2">${CALLER_EXAMPLES.map((v, i) => button(`data-ex="${i}"`, escapeHtml(v))).join('')}</div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${panel('What the code gives the OS', '<pre data-ui="call" class="text-xs sm:text-sm font-mono text-cyan-300 whitespace-pre-wrap break-all"></pre>')}
                ${panel('How the OS understands it', '<div data-ui="parsed" class="space-y-2 text-sm"></div>')}
            </div>
            ${storyBox('')}`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.mode, [['shell', '1. One string handed to /bin/sh'], ['list', '2. Direct argument list (no shell)']], 'shell', val => {
            this.mode = val;
            this.render();
        });
        host.querySelectorAll('[data-ex]').forEach(btn => {
            btn.onclick = () => {
                this.value = CALLER_EXAMPLES[Number(btn.dataset.ex)];
                this.render();
            };
        });
        this.render();
    }

    render() {
        const hasOp = /[;|&]/.test(this.value);
        if (this.mode === 'shell') {
            this.ui.call.textContent = `/bin/sh -c "ping -c 1 ${this.value}"`;
            if (hasOp) {
                const sep = this.value.match(/[;|&]/)[0];
                const [left, right] = this.value.split(sep);
                this.ui.parsed.innerHTML = `
                    <div class="p-2.5 rounded bg-slate-900 border border-slate-800 font-mono text-slate-200">Command 1: ping -c 1 ${escapeHtml(left.trim())}</div>
                    <div class="p-2.5 rounded bg-amber-950/50 border border-amber-500/40 font-mono text-amber-200">Operator "${escapeHtml(sep)}" starts Command 2: ${escapeHtml(right.trim())}</div>`;
                this.ui.story.textContent = 'Because the string went through /bin/sh, the shell read the special symbol and split it into two commands.';
            } else {
                this.ui.parsed.innerHTML = `<div class="p-2.5 rounded bg-slate-900 border border-slate-800 font-mono text-emerald-300">Single command: ping -c 1 ${escapeHtml(this.value)}</div>`;
                this.ui.story.textContent = 'No special symbols here, so only ping runs.';
            }
        } else {
            this.ui.call.textContent = JSON.stringify(['ping', '-c', '1', this.value]);
            this.ui.parsed.innerHTML = `
                <div class="p-2.5 rounded bg-emerald-950/50 border border-emerald-500/40 font-mono text-emerald-200">Tool: ping</div>
                <div class="p-2.5 rounded bg-slate-900 border border-slate-800 font-mono text-slate-200">Plain text argument: "${escapeHtml(this.value)}"</div>`;
            this.ui.story.textContent = hasOp
                ? 'Without a shell in the middle, ";" or "|" is treated as ordinary letters in the argument—ping sees one literal value and runs nothing else.'
                : 'Ping receives the address directly as one argument.';
        }
    }
}

// =====================================================================
// 4. Combining commands with ;, &&, ||, |
// =====================================================================

export class OperatorLabSim {
    constructor(host) {
        this.firstOk = true;
        this.op = '&&';
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><div class="text-sm font-semibold text-slate-200 mb-2">1. First command outcome</div><div class="flex flex-wrap gap-2" data-ui="first"></div></div>
                <div><div class="text-sm font-semibold text-slate-200 mb-2">2. Connecting symbol</div><div class="flex flex-wrap gap-2" data-ui="ops"></div></div>
            </div>
            <div>${button('data-run', 'Run line', PRIMARY)}</div>
            ${panel('Shell output', '<pre data-ui="out" class="text-sm font-mono text-slate-200 min-h-[4.5rem] whitespace-pre-wrap"></pre>')}
            ${storyBox('Pick an outcome and an operator, then press Run line.')}`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.first, [['ok', 'Succeeds (exit 0)'], ['fail', 'Fails (exit 1)']], 'ok', val => { this.firstOk = val === 'ok'; });
        new ChoiceRow(this.ui.ops, [[';', ';'], ['&&', '&&'], ['||', '||'], ['|', '|']], '&&', val => { this.op = val; });
        host.querySelector('[data-run]').onclick = () => this.run();
    }

    run() {
        const line = `${this.firstOk ? 'echo first' : 'badcmd'} ${this.op} echo second`;
        const ranSecond = this.op === ';' || this.op === '|' || (this.op === '&&' && this.firstOk) || (this.op === '||' && !this.firstOk);
        const out1 = this.firstOk ? 'first' : 'sh: badcmd: not found (exit 1)';
        this.ui.out.textContent = `$ ${line}\n${this.op === '|' ? '' : out1 + '\n'}${ranSecond ? 'second' : '(second command was skipped)'}`;
        this.ui.story.textContent = this.op === ';' ? '";" runs the second command regardless of whether the first succeeded or failed.'
            : this.op === '&&' ? (ranSecond ? 'First succeeded (0), so && moved on to the second.' : 'First failed (1), so && stopped and skipped the second.')
            : this.op === '||' ? (ranSecond ? 'First failed (1), so || ran the fallback second command.' : 'First already succeeded (0), so || skipped the second.')
            : '"|" starts both sides together and passes the first command\'s output into the second.';
    }
}

// =====================================================================
// 5. Redirecting stdout (Screen vs /dev/null vs > vs >>)
// =====================================================================

export class RedirectSim {
    constructor(host) {
        this.notes = '';
        this.mode = 'screen';
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2" data-ui="modes"></div>
            <div class="flex flex-wrap gap-2">${button('data-run', 'Run date command', PRIMARY)}${button('data-clear', 'Clear notes.txt')}</div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                ${panel('What appeared on screen', '<pre data-ui="screen" class="text-sm font-mono text-emerald-300 min-h-[4rem] whitespace-pre-wrap"></pre>')}
                ${panel('Contents of notes.txt', '<pre data-ui="file" class="text-sm font-mono text-amber-300 min-h-[4rem] whitespace-pre-wrap"></pre>')}
            </div>
            ${storyBox('Run the command with each setting and compare the screen with notes.txt.')}`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.modes, [['screen', 'Screen'], ['null', '> /dev/null'], ['over', '> notes.txt'], ['app', '>> notes.txt']], 'screen', val => { this.mode = val; });
        host.querySelector('[data-run]').onclick = () => this.run();
        host.querySelector('[data-clear]').onclick = () => {
            this.notes = '';
            this.ui.file.textContent = '(empty)';
            this.ui.story.textContent = 'Cleared notes.txt.';
        };
        this.ui.file.textContent = '(empty)';
        this.ui.screen.textContent = '(nothing yet)';
    }

    run() {
        const line = `Tue 12:0${Math.floor(Math.random() * 9)} UTC`;
        if (this.mode === 'screen') {
            this.ui.screen.textContent = line;
            this.ui.story.textContent = 'Without >, output goes straight to the screen.';
        } else if (this.mode === 'null') {
            this.ui.screen.textContent = '(nothing printed)';
            this.ui.story.textContent = '/dev/null throws every byte away.';
        } else if (this.mode === 'over') {
            this.notes = line;
            this.ui.screen.textContent = '(sent to file)';
            this.ui.story.textContent = '> overwrote notes.txt with the new line.';
        } else {
            this.notes = this.notes ? `${this.notes}\n${line}` : line;
            this.ui.screen.textContent = '(appended to file)';
            this.ui.story.textContent = '>> added the new line at the bottom without erasing older lines.';
        }
        this.ui.file.textContent = this.notes || '(empty)';
    }
}

// =====================================================================
// 6. Command substitution $(...)
// =====================================================================

const SUB_EXAMPLES = {
    hello: ['echo Hello $(whoami)', 'whoami', 'maya', 'echo Hello maya', 'Hello maya'],
    dns: ['nslookup $(hostname).internal.example', 'hostname', 'web01', 'nslookup web01.internal.example', 'Query sent for web01.internal.example']
};

export class SubshellSim {
    constructor(host) {
        this.key = 'hello';
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2" data-ui="pick"></div>
            <div>${button('data-step', 'Evaluate step by step', PRIMARY)}</div>
            <div class="space-y-2" data-ui="steps"></div>
            ${storyBox('Click Evaluate to watch the inner command run first.')}`);
        this.ui = collectUi(host);
        new ChoiceRow(this.ui.pick, [['hello', 'echo Hello $(whoami)'], ['dns', 'nslookup $(hostname).internal.example']], 'hello', val => {
            this.key = val;
            this.ui.steps.innerHTML = '';
        });
        host.querySelector('[data-step]').onclick = () => this.run();
    }

    async run() {
        const [orig, inner, out, finalCmd, finalOut] = SUB_EXAMPLES[this.key];
        const row = (label, text, color = 'text-slate-200') =>
            `<div class="p-3 rounded-lg bg-slate-950 border border-slate-800 text-sm"><span class="text-slate-400 mr-2">${label}:</span><span class="font-mono ${color}">${escapeHtml(text)}</span></div>`;
        this.ui.steps.innerHTML = row('Start', orig);
        await wait(550);
        this.ui.steps.innerHTML += row(`1. Run $(${inner}) first`, out, 'text-purple-300');
        await wait(550);
        this.ui.steps.innerHTML += row('2. Paste into outer command', finalCmd, 'text-cyan-300');
        await wait(550);
        this.ui.steps.innerHTML += row('3. Result', finalOut, 'text-emerald-300');
        this.ui.story.textContent = `Notice "${inner}" finished before "${orig.split(' ')[0]}" even started.`;
    }
}

// =====================================================================
// 7. Waiting vs. Background
// =====================================================================

export class WaitVsAsyncSim {
    constructor(host) {
        this.asyncMode = false;
        this.turn = 0;
        host.innerHTML = simBox(`
            <div data-ui="toggle"></div>
            <div>${button('data-send', 'Send 3-second server task', PRIMARY)}</div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                ${panel('Browser reply', '<div data-ui="browser" class="text-sm text-slate-300">Ready</div>')}
                ${panel('Server worker', '<div data-ui="worker" class="text-sm text-slate-300">Idle</div>')}
            </div>
            ${storyBox('Send the task with background mode off, then turn it on and compare.')}`);
        this.ui = collectUi(host);
        new Switch(this.ui.toggle, 'Reply without waiting (background)', false, isOn => { this.asyncMode = isOn; });
        host.querySelector('[data-send]').onclick = () => this.send();
    }

    async send() {
        const turn = ++this.turn;
        this.ui.browser.innerHTML = '<span class="text-amber-300 font-semibold">Waiting for server...</span>';
        this.ui.worker.innerHTML = '<span class="text-cyan-300 font-semibold">Running 3s job...</span>';
        if (this.asyncMode) {
            await wait(120);
            if (turn !== this.turn) return;
            this.ui.browser.innerHTML = '<span class="text-emerald-300 font-semibold">200 OK in 4 ms!</span>';
            this.ui.story.textContent = 'The browser got 200 OK right away, even though the server worker is still busy.';
            await wait(2900);
            if (turn !== this.turn) return;
            this.ui.worker.innerHTML = '<span class="text-slate-300">Background job finished</span>';
        } else {
            await wait(3000);
            if (turn !== this.turn) return;
            this.ui.worker.innerHTML = '<span class="text-slate-300">Job finished</span>';
            this.ui.browser.innerHTML = '<span class="text-emerald-300 font-semibold">200 OK after 3,000 ms</span>';
            this.ui.story.textContent = 'Because the server waited, the 3-second job slowed the browser down by 3 seconds.';
        }
    }
}

// =====================================================================
// 8. DNS lookup & authoritative log
// =====================================================================

export class DnsLookupSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2">
                ${button('data-dom="shop.helper.example"', 'nslookup shop.helper.example')}
                ${button('data-dom="maya.helper.example"', 'nslookup maya.helper.example')}
                ${button('data-dom="ping42.helper.example"', 'nslookup ping42.helper.example')}
            </div>
            ${panel('DNS server log for helper.example', '<pre data-ui="log" class="text-sm font-mono text-amber-300 min-h-[5rem] whitespace-pre-wrap"></pre>')}
            ${storyBox('Run a lookup to see what the owner of helper.example records.')}`);
        this.ui = collectUi(host);
        this.ui.log.textContent = 'Waiting for queries...';
        this.entries = [];
        host.querySelectorAll('[data-dom]').forEach(btn => {
            btn.onclick = () => {
                this.entries.push(`A? ${btn.dataset.dom}`);
                this.ui.log.textContent = this.entries.join('\n');
                this.ui.story.textContent = `The DNS log recorded the exact subdomain "${btn.dataset.dom.split('.')[0]}".`;
            };
        });
    }
}
