/**
 * Simulators for the Path Traversal background page.
 * A small pretend Linux disk and a few text tools. Nothing is read from the real computer.
 */
import { escapeHtml, wait, collectUi, simBox, panel, storyBox, browserWindow, button, PRIMARY, ChoiceRow, NetworkPanel, PartExplorer } from '../web-fundamentals/sim-kit.js?v=20261201c';

// =====================================================================
// The pretend disk
// =====================================================================

const folder = (about, children) => ({ about, children });
const file = (about, text) => ({ about, text });
const DISK = folder('The root: the top of the tree. Every absolute path starts here.', {
    etc: folder('Settings for the whole computer, mostly plain text files.', {
        hostname: file('The computer\'s name.', 'web-01'),
        hosts: file('A small list of names and network addresses.', '127.0.0.1  localhost'),
        passwd: file('The list of accounts. Despite the name, it normally holds no passwords.', 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nmaya:x:1000:1000:Maya:/home/maya:/bin/bash')
    }),
    home: folder('One folder for each person who uses the computer.', {
        maya: folder('Maya\'s own files.', {
            latest: { about: 'A symbolic link: a shortcut to /home/maya/reports/2026.', link: '/home/maya/reports/2026' },
            'notes.txt': file('A text file.', 'Buy cat food'),
            photos: folder('Maya\'s photos.', { 'cat.png': file('A picture.', '(picture data)'), 'dog.png': file('A picture.', '(picture data)') }),
            reports: folder('Maya\'s reports, one folder for each year.', {
                '2026': folder('This year.', { 'summary.txt': file('A text file.', 'Sales went up') }),
                'notes.txt': file('A different file that happens to have the same name.', 'Ask Sam about March')
            })
        })
    }),
    var: folder('Files that change while the computer runs, such as logs and websites.', {
        log: folder('Records of what programs have done.', { 'access.log': file('A list of requests the website received.', 'GET /image?filename=218.png 200') }),
        www: folder('The usual place for websites.', {
            html: folder('Pages.', { 'index.html': file('The home page.', '<h1>Welcome</h1>') }),
            images: folder('Pictures for the shop.', { '218.png': file('A product picture.', '(picture data)'), '219.png': file('A product picture.', '(picture data)') })
        })
    }),
    tmp: folder('Temporary files. They may be deleted at any time.', {})
});

const splitPath = path => path.split('/').filter(Boolean);
const toPath = parts => '/' + parts.join('/');
const childrenOf = node => (node.children && Object.keys(node.children)) || [];
const hasOwn = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);

function nodeAt(parts) {
    return parts.reduce((node, name) => (node && node.children && hasOwn(node.children, name) ? node.children[name] : null), DISK);
}

/**
 * Follows a path the way Linux does: every step must exist, and links are followed.
 * Returns { steps: [{ piece, at, note, isError }], path, node, error }
 */
function walk(startPath, text) {
    let parts = text.startsWith('/') ? [] : splitPath(startPath);
    const steps = [];
    if (text.startsWith('/')) steps.push({ piece: '/', at: '/', note: 'starts at the root' });
    const pieces = splitPath(text);
    for (let i = 0; i < pieces.length; i++) {
        const piece = pieces[i];
        const here = nodeAt(parts);
        const fail = note => {
            steps.push({ piece, at: toPath(parts), note, isError: true });
            return { steps, path: null, node: null, error: note };
        };
        if (!here.children) return fail(`${parts[parts.length - 1]} is a file, so you cannot go further`);
        if (piece === '.') steps.push({ piece, at: toPath(parts), note: 'stays here' });
        else if (piece === '..') {
            const wasRoot = parts.length === 0;
            parts = parts.slice(0, -1);
            steps.push({ piece, at: toPath(parts), note: wasRoot ? 'nothing above the root, so it stays' : 'up one level' });
        } else {
            if (!hasOwn(here.children, piece)) return fail(`nothing called "${piece}" here`);
            const next = here.children[piece];
            if (next.link) {
                parts = splitPath(next.link);
                steps.push({ piece, at: toPath(parts), note: 'a shortcut, so it jumps' });
            } else {
                parts = [...parts, piece];
                steps.push({ piece, at: toPath(parts), note: next.children ? 'down into this folder' : 'the file' });
            }
        }
    }
    const node = nodeAt(parts);
    if (text.endsWith('/') && text !== '/' && !node.children) {
        const note = 'the slash at the end asks for a folder, but this is a file';
        steps.push({ piece: '/', at: toPath(parts), note, isError: true });
        return { steps, path: null, node: null, error: note };
    }
    return { steps, path: toPath(parts), node, error: null };
}

/** Tidies an absolute path using its text only. */
function normalize(path) {
    const out = [];
    splitPath(path).forEach(piece => {
        if (piece === '..') out.pop();
        else if (piece !== '.') out.push(piece);
    });
    return toPath(out);
}

const iconFor = node => (node.link ? '🔗' : node.children ? '📁' : '📄');
const isReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pop = el => { if (el && !isReduced()) el.animate([{ transform: 'scale(0.9)', opacity: 0.3 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, easing: 'ease-out' }); };
const INPUT = 'w-full min-w-0 px-4 py-2.5 rounded-lg bg-white text-slate-900 text-base font-mono border-2 border-slate-400 focus:border-cyan-500 outline-none';
const field = (key, label, max = 80) => `
    <label class="block min-w-0"><span class="block text-sm font-semibold text-slate-200 mb-1.5">${label}</span>
    <input data-ui="${key}" type="text" maxlength="${max}" autocomplete="off" autocapitalize="off" spellcheck="false" class="${INPUT}" /></label>`;
const examples = list => `<div class="flex flex-wrap gap-2">${list.map(([label], i) => button(`data-example="${i}"`, escapeHtml(label))).join('')}</div>`;
const mono = (text, color = 'text-cyan-300') => `<span class="font-mono font-bold break-all ${color}">${escapeHtml(text)}</span>`;

/** Draws the folders along the way to `current`. Everything else stays closed. */
function treeHtml(current, { openAll = false, clickable = false } = {}) {
    const target = current === null ? null : splitPath(current).join('/');
    const rows = [];
    const visit = (name, node, parts, depth) => {
        const key = parts.join('/');
        const isHere = target === key;
        const isOpen = openAll || key === '' || (target !== null && (target === key || target.startsWith(key + '/')));
        const look = `flex items-center gap-2 w-full text-left px-2 py-1 rounded text-sm font-mono ${isHere ? 'bg-cyan-900 text-white font-bold' : 'text-slate-300'} ${clickable ? 'hover:bg-slate-900' : ''}`;
        const body = `<span aria-hidden="true">${iconFor(node)}</span><span class="truncate">${escapeHtml(name)}</span>${isHere ? '<span class="ml-auto text-xs font-sans font-normal text-cyan-200 whitespace-nowrap">here</span>' : ''}`;
        rows.push(clickable
            ? `<button type="button" data-node="/${escapeHtml(key)}" aria-current="${isHere}" class="${look}" style="padding-left:${8 + depth * 16}px">${body}</button>`
            : `<div ${isHere ? 'data-here' : ''} class="${look}" style="padding-left:${8 + depth * 16}px">${body}</div>`);
        if (isOpen) childrenOf(node).forEach(child => visit(child, node.children[child], [...parts, child], depth + 1));
    };
    visit('/', DISK, [], 0);
    return rows.join('');
}

// =====================================================================
// 1. Folder tour
// =====================================================================

export class FolderTour {
    constructor(host) {
        this.current = '/';
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${panel('The server\'s disk', '<div data-ui="tree" class="min-h-[20rem]"></div>')}
                ${panel('What is it for?', '<div data-ui="info" class="space-y-3" aria-live="polite"></div>')}
            </div>`);
        this.ui = collectUi(host);
        this.draw();
    }

    draw() {
        const parts = splitPath(this.current);
        const node = nodeAt(parts);
        this.ui.tree.innerHTML = treeHtml(this.current, { clickable: true });
        this.ui.tree.querySelectorAll('[data-node]').forEach(btn => {
            btn.onclick = () => {
                this.current = btn.dataset.node;
                this.draw();
                [...this.ui.tree.querySelectorAll('[data-node]')].find(b => b.dataset.node === this.current).focus({ preventScroll: true });
            };
        });
        const kind = node.link ? 'Shortcut' : node.children ? 'Folder' : 'File';
        this.ui.info.innerHTML = `
            <div class="text-sm text-slate-400">${kind}</div>
            <div class="text-lg">${mono(this.current)}</div>
            <p class="text-sm text-white leading-relaxed">${node.about}</p>
            ${node.text !== undefined ? `<div class="text-xs font-semibold text-slate-400">What is inside</div><pre class="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-emerald-300 whitespace-pre-wrap break-words">${escapeHtml(node.text)}</pre>` : ''}
            ${node.children ? `<p class="text-sm text-slate-300">${childrenOf(node).length ? `Contains: ${childrenOf(node).map(escapeHtml).join(', ')}` : 'Empty at the moment.'}</p>` : ''}`;
    }
}

// =====================================================================
// 2. The parts of a path
// =====================================================================

const COLORS = { root: '#fbbf24', folder: '#38bdf8', dots: '#e879f9', name: '#34d399', ext: '#fb923c', sep: '#94a3b8' };
const PATHS = {
    absolute: {
        label: 'Absolute',
        parts: [
            ['/', 'The root', 'The first slash means: start at the top of the tree. This makes the path absolute.', 'root'],
            ['home', 'A folder', 'From the root, go down into home.', 'folder'],
            ['/', 'A separator', 'This slash only separates two names. It is not the root, because it does not come first.', 'sep'],
            ['maya', 'A folder', 'From home, go down into maya.', 'folder'],
            ['/', 'A separator', 'It separates two names.', 'sep'],
            ['cat', 'The file\'s name', 'The last piece is the file itself.', 'name'],
            ['.png', 'The extension', 'It suggests that the file is a picture. It is still only part of the name.', 'ext']
        ]
    },
    relative: {
        label: 'Relative',
        parts: [
            ['photos', 'A folder in the current folder', 'There is no slash in front, so this path starts wherever you are now.', 'folder'],
            ['/', 'A separator', 'It separates two names.', 'sep'],
            ['cat', 'The file\'s name', 'If you are in /home/maya, the full path is /home/maya/photos/cat.png. Somewhere else, it would be a different file, or none.', 'name'],
            ['.png', 'The extension', 'It suggests that the file is a picture.', 'ext']
        ]
    },
    windows: {
        label: 'Windows',
        parts: [
            ['C:', 'The drive', 'Windows gives each drive a letter, and each drive has its own root.', 'dots'],
            ['\\', 'The root of the drive', 'Start at the top of drive C. This makes the path absolute.', 'root'],
            ['Users', 'A folder', 'The Windows folder for people, like home on Linux.', 'folder'],
            ['\\', 'A separator', 'Windows normally separates names with a backslash.', 'sep'],
            ['Maya', 'A folder', 'From Users, go down into Maya.', 'folder'],
            ['\\', 'A separator', 'It separates two names.', 'sep'],
            ['cat', 'The file\'s name', 'The last piece is the file itself.', 'name'],
            ['.png', 'The extension', 'It suggests that the file is a picture.', 'ext']
        ]
    }
};

export class PathReader {
    constructor(host) {
        host.innerHTML = simBox('<div class="flex flex-wrap gap-2" data-ui="kinds"></div><div data-ui="parts"></div>');
        const ui = collectUi(host);
        const partsOf = kind => PATHS[kind].parts.map(([text, name, what, color]) => ({ text, name, what, color: COLORS[color] }));
        const explorer = new PartExplorer(ui.parts, partsOf('absolute'));
        new ChoiceRow(ui.kinds, Object.entries(PATHS).map(([k, p]) => [k, p.label]), 'absolute', kind => explorer.setParts(partsOf(kind)));
    }
}

// =====================================================================
// 3. Folder walker
// =====================================================================

const WALK_EXAMPLES = [['cat.png'], ['../notes.txt'], ['./dog.png'], ['../../../../home/maya'], ['/etc/hostname'], ['nowhere/../cat.png']];

export class FolderWalker {
    constructor(host) {
        this.run = 0;
        host.innerHTML = simBox(`
            <div><div class="text-sm font-semibold text-slate-200 mb-2">Start in</div><div class="flex flex-wrap gap-2" data-ui="starts"></div></div>
            <div class="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">${field('input', 'Path to follow')}${button('data-ui="go"', 'Follow it', PRIMARY)}</div>
            ${examples(WALK_EXAMPLES)}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${panel('Where you are', '<div data-ui="tree" class="min-h-[17rem]"></div>')}
                ${panel('Move by move', '<div data-ui="steps" class="space-y-1.5 min-h-[17rem]"></div>')}
            </div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        this.starts = new ChoiceRow(this.ui.starts, [['/home/maya/photos', '/home/maya/photos'], ['/home/maya', '/home/maya'], ['/var/www', '/var/www'], ['/', '/']], '/home/maya/photos', () => this.reset());
        this.ui.go.onclick = () => this.follow();
        this.ui.input.onkeydown = e => { if (e.key === 'Enter') this.follow(); };
        host.querySelectorAll('[data-example]').forEach(btn => {
            btn.onclick = () => {
                this.ui.input.value = WALK_EXAMPLES[Number(btn.dataset.example)][0];
                this.follow();
            };
        });
        this.ui.input.value = '../notes.txt';
        this.reset();
    }

    reset() {
        this.run++;
        this.ui.tree.innerHTML = treeHtml(this.starts.value);
        this.ui.steps.innerHTML = '<p class="text-sm text-slate-400">No moves yet.</p>';
        this.ui.story.textContent = `You are in ${this.starts.value}. Type a path and follow it.`;
    }

    async follow() {
        const run = ++this.run;
        const text = this.ui.input.value.trim();
        this.ui.tree.innerHTML = treeHtml(this.starts.value);
        this.ui.steps.innerHTML = '';
        if (!text) {
            this.ui.story.textContent = 'Type a path first.';
            return;
        }
        const result = walk(this.starts.value, text);
        this.ui.story.textContent = text.startsWith('/') ? 'This path starts with a slash, so it begins at the root. Where you are does not matter.' : `No slash in front, so it begins where you are: ${this.starts.value}.`;
        for (const step of result.steps) {
            await wait(isReduced() ? 0 : 750);
            if (run !== this.run) return;
            this.ui.steps.insertAdjacentHTML('beforeend', `
                <div class="grid grid-cols-[minmax(3rem,auto)_1fr] gap-x-3 items-baseline px-2.5 py-1.5 rounded-lg text-sm ${step.isError ? 'bg-rose-950/60 text-rose-200' : 'bg-slate-900 text-slate-200'}">
                    <span class="font-mono font-bold break-all ${step.isError ? 'text-rose-300' : 'text-amber-200'}">${escapeHtml(step.piece)}</span>
                    <span>${escapeHtml(step.note)}${step.isError ? '' : ` <span class="block font-mono text-xs text-cyan-300 break-all">${escapeHtml(step.at)}</span>`}</span>
                </div>`);
            pop(this.ui.steps.lastElementChild);
            this.ui.tree.innerHTML = treeHtml(step.at);
        }
        if (result.error) this.ui.story.textContent = `It stops there: ${result.error}.`;
        else if (result.node.children) this.ui.story.textContent = `You arrive at the folder ${result.path}.`;
        else this.ui.story.textContent = `You arrive at the file ${result.path}.${text.startsWith('/') ? '' : ' A different starting folder could lead somewhere else.'}`;
    }
}

// =====================================================================
// 4. Picture shop
// =====================================================================

const SHOP = {
    '218.png': { label: 'Running shoe', type: 'image/png', body: '‰PNG ... (bytes of a picture)', picture: '👟' },
    '219.png': { label: 'Sun hat', type: 'image/png', body: '‰PNG ... (bytes of a picture)', picture: '👒' },
    '300.png': { label: 'A missing picture' },
    'prices.txt': { label: 'A text file, sent as a picture', type: 'image/png', body: 'shoe 80\nhat 25', isText: true }
};
const SHOP_FOLDER = '/var/www/images/';

export class PictureShop {
    constructor(host) {
        this.run = 0;
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2">${Object.entries(SHOP).map(([name, s]) => button(`data-file="${name}"`, s.label)).join('')}</div>
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="space-y-4 min-w-0">
                    ${browserWindow('https://shop.example', 'h-56', '<div class="h-full flex items-center justify-center text-slate-500 text-sm">Pick something above</div>')}
                    ${panel('The program on the server', '<pre data-ui="code" class="text-sm font-mono text-slate-200 whitespace-pre-wrap break-words leading-relaxed"></pre>')}
                </div>
                ${panel('Messages sent', '<div data-ui="network"></div>')}
            </div>
            ${storyBox('Pick a product and follow its picture from the disk to the page.')}`);
        this.ui = collectUi(host);
        this.network = new NetworkPanel(this.ui.network);
        host.querySelectorAll('[data-file]').forEach(btn => { btn.onclick = () => this.open(btn.dataset.file); });
        this.code('...', 0);
    }

    code(name, line) {
        const lines = [
            `filename = ${name === '...' ? 'the value in the request' : `"${name}"`}`,
            `folder   = "${SHOP_FOLDER}"`,
            `path     = ${name === '...' ? 'folder + filename' : `"${SHOP_FOLDER}${name}"`}`,
            'send(read_file(path))'
        ];
        this.ui.code.innerHTML = lines.map((text, i) => `<div class="px-2 rounded ${line === i + 1 ? 'bg-cyan-900 text-white' : ''}">${escapeHtml(text)}</div>`).join('');
    }

    async open(name) {
        const run = ++this.run;
        const item = SHOP[name];
        const address = `/image?filename=${name}`;
        const pause = async ms => {
            await wait(isReduced() ? ms / 3 : ms);
            return run === this.run;
        };
        this.ui.address.textContent = `https://shop.example${address}`;
        this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center text-slate-500 text-sm">Waiting...</div>';
        this.ui.story.textContent = `The browser asks for ${address}.`;
        this.code('...', 0);
        if (!await pause(1100)) return;
        this.code(name, 1);
        this.ui.story.textContent = `The program takes the value of filename: ${name}.`;
        if (!await pause(1500)) return;
        this.code(name, 3);
        this.ui.story.textContent = `It adds the name to its folder: ${SHOP_FOLDER}${name}.`;
        if (!await pause(1700)) return;
        this.code(name, 4);

        this.network.add({
            method: 'GET', path: address, status: item.type ? '200' : '404',
            request: `GET ${address} HTTP/1.1\nHost: shop.example`,
            response: item.type ? `HTTP/1.1 200 OK\nContent-Type: ${item.type}\n\n${item.body}` : 'HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nNo such file'
        });
        if (item.picture) {
            this.ui.page.innerHTML = `<div class="h-full flex items-center justify-center text-8xl" role="img" aria-label="${item.label}">${item.picture}</div>`;
            this.ui.story.textContent = 'The bytes arrive with the label image/png, and they really are a picture. The browser draws it.';
        } else if (item.isText) {
            this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center"><div class="w-28 h-24 border-2 border-slate-400 flex items-center justify-center text-sm text-slate-600 text-center p-2">broken picture</div></div>';
            this.ui.story.textContent = 'The label says picture, but the bytes are text. The browser cannot draw them and shows a broken picture. The text did arrive, though: read the response in the list of messages.';
        } else {
            this.ui.page.innerHTML = '<div class="h-full flex items-center justify-center"><div class="w-28 h-24 border-2 border-slate-400 flex items-center justify-center text-sm text-slate-600 text-center p-2">broken picture</div></div>';
            this.ui.story.textContent = `There is no file at ${SHOP_FOLDER}${name}, so the server answered 404. On the page this looks like a broken picture too, so the response is where you find out why.`;
        }
        pop(this.ui.page.firstElementChild);
    }
}

// =====================================================================
// 5. Building a path
// =====================================================================

const squeeze = (base, name) => (base.endsWith('/') ? base + name : `${base}/${name}`);
const keepSlash = (path, source) => (source.endsWith('/') && path !== '/' ? `${path}/` : path);
const JOINERS = [
    ['Glue the text', 'base + name', (b, n) => b + n, 'Puts one text after the other and changes nothing.'],
    ['Python', 'os.path.join(base, name)', (b, n) => (n.startsWith('/') ? n : squeeze(b, n)), 'Adds a slash if needed. A name that starts with / replaces the base.'],
    ['Node.js', 'path.join(base, name)', (b, n) => keepSlash(normalize(n ? `${b}/${n}` : b), n || b), 'Always keeps the base, then tidies dots and slashes.'],
    ['Node.js', 'path.resolve(base, name)', (b, n) => normalize(n.startsWith('/') ? n : `${b}/${n}`), 'A name that starts with / replaces the base. Then it tidies.']
];
const JOIN_EXAMPLES = [['cat.png'], ['pets/cat.png'], ['/pets/cat.png'], ['../notes.txt']];

export class JoinSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div><div class="text-sm font-semibold text-slate-200 mb-2">Base folder, chosen by the program</div><div class="flex flex-wrap gap-2" data-ui="bases"></div></div>
            ${field('input', 'Name that arrives later', 50)}
            ${examples(JOIN_EXAMPLES)}
            <div class="space-y-2" data-ui="rows" aria-live="polite"></div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        this.bases = new ChoiceRow(this.ui.bases, [['/home/maya', '/home/maya'], ['/home/maya/', '/home/maya/ (slash at the end)']], '/home/maya', () => this.draw());
        this.ui.input.oninput = () => this.draw();
        host.querySelectorAll('[data-example]').forEach(btn => {
            btn.onclick = () => {
                this.ui.input.value = JOIN_EXAMPLES[Number(btn.dataset.example)][0];
                this.draw();
            };
        });
        this.ui.input.value = 'cat.png';
        this.draw();
    }

    draw() {
        const base = this.bases.value;
        const name = this.ui.input.value.trim();
        const results = JOINERS.map(([, , join]) => join(base, name));
        this.ui.rows.innerHTML = JOINERS.map(([language, code, , what], i) => {
            const path = results[i];
            const keepsBase = path.startsWith(base);
            const shown = keepsBase
                ? `<span class="text-amber-200">${escapeHtml(base)}</span><span class="text-emerald-300">${escapeHtml(path.slice(base.length))}</span>`
                : `<span class="text-emerald-300">${escapeHtml(path)}</span>`;
            return `
                <div class="grid grid-cols-1 md:grid-cols-[15rem_1fr] gap-x-4 gap-y-1 p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div class="min-w-0"><div class="text-sm font-semibold text-white">${language}</div><div class="text-xs font-mono text-slate-400 break-words">${code}</div></div>
                    <div class="min-w-0"><div class="font-mono font-bold text-base break-all">${shown}</div><div class="text-xs text-slate-400 mt-0.5">${what}</div></div>
                </div>`;
        }).join('');
        this.ui.story.textContent = this.explain(base, name, results);
    }

    explain(base, name, results) {
        if (!name) return 'With no name, you mostly get the base folder back.';
        if (name.startsWith('/')) return 'The name starts with a slash. Two of these functions treat it as an absolute path and forget the base folder. The other two keep both parts.';
        if (splitPath(name).includes('..')) {
            const glued = base.endsWith('/') ? 'Gluing and the Python join leave the two dots in the text, for the operating system to follow later.' : 'Gluing makes "maya.." one odd name, because no slash was added. The Python join leaves the two dots in the text, for the operating system to follow later.';
            return `${glued} The Node.js functions work them out straight away.`;
        }
        if (!base.endsWith('/')) return `Gluing gives ${results[0]}, because nobody added a slash. The other functions add it.`;
        return new Set(results).size === 1 ? 'All four agree here. Try a name that starts with a slash, or one with two dots.' : 'Compare the rows: the same two parts do not always give the same path.';
    }
}

// =====================================================================
// 6. Many spellings
// =====================================================================

const SPELLINGS = [
    ['Extra dots', '/home/maya/notes.txt', '/home/./maya/photos/../notes.txt'],
    ['Extra slashes', '/home/maya/notes.txt', '/home//maya///notes.txt'],
    ['Looks similar', '/home/maya/notes.txt', '/home/maya/reports/notes.txt'],
    ['Through a shortcut', '/home/maya/notes.txt', '/home/maya/latest/../notes.txt']
];

export class SpellingSim {
    constructor(host) {
        host.innerHTML = simBox(`
            ${examples(SPELLINGS)}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${field('first', 'First path')}${field('second', 'Second path')}</div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3" data-ui="cards" aria-live="polite"></div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        host.querySelectorAll('[data-example]').forEach(btn => { btn.onclick = () => this.load(Number(btn.dataset.example)); });
        this.ui.first.oninput = () => this.draw();
        this.ui.second.oninput = () => this.draw();
        this.load(0);
    }

    load(i) {
        this.ui.first.value = SPELLINGS[i][1];
        this.ui.second.value = SPELLINGS[i][2];
        this.draw();
        [...this.ui.cards.children].forEach(pop);
    }

    draw() {
        const [a, b] = [this.ui.first.value.trim(), this.ui.second.value.trim()];
        if (!a.startsWith('/') || !b.startsWith('/')) {
            this.ui.cards.innerHTML = '';
            this.ui.story.textContent = 'Start both paths with a slash, so that we know where they begin.';
            return;
        }
        const [tidyA, tidyB] = [normalize(a), normalize(b)];
        const [realA, realB] = [walk('/', a), walk('/', b)];
        const sameReal = !realA.error && !realB.error && realA.path === realB.path;
        const card = (title, note, left, right, same) => `
            <div class="p-4 rounded-xl border min-w-0 ${same ? 'bg-emerald-950/40 border-emerald-700' : 'bg-slate-950 border-slate-700'}">
                <div class="text-sm font-semibold text-white">${title}</div><div class="text-xs text-slate-400 mb-2">${note}</div>
                <div class="text-sm space-y-1">${mono(left)}<br>${mono(right)}</div>
                <div class="mt-2 text-sm font-semibold ${same ? 'text-emerald-300' : 'text-amber-200'}">${same ? 'The same' : 'Different'}</div>
            </div>`;
        this.ui.cards.innerHTML = card('Compare the text', 'letter by letter', a, b, a === b)
            + card('Normalize first', 'text only, the disk is not used', tidyA, tidyB, tidyA === tidyB)
            + card('Resolve first', 'follows the real folders', realA.error ? 'not found' : realA.path, realB.error ? 'not found' : realB.path, sameReal);
        this.ui.story.textContent = this.explain(a, b, tidyA === tidyB, realA, realB, sameReal);
    }

    explain(a, b, sameTidy, realA, realB, sameReal) {
        if (realA.error || realB.error) return `The disk has no such place: ${realA.error || realB.error}. Normalizing does not notice, because it only looks at the text.`;
        if (a === b) return 'Exactly the same text, so of course it is the same place. Change one of them.';
        if (sameTidy && !sameReal) return 'Here the answers differ. "latest" is a shortcut to reports/2026, so going up from it lands in reports, not in maya. Only the disk knows that.';
        if (sameReal && sameTidy) return 'As text they are different, but both lead to the same file.';
        if (sameReal) return 'Only by following the disk do we find that they lead to the same place.';
        return 'These really are two different places, even though the names look alike.';
    }
}

// =====================================================================
// 7. Text tools
// =====================================================================

const TOOLS = { contains: 'contains', starts: 'starts with', ends: 'ends with', remove: 'remove it' };
const TEXT_EXAMPLES = [['A file name', 'holiday.png', '.png', 'ends'], ['A folder at the start', '/home/maya/notes.txt', '/home/maya/', 'starts'], ['Only part of it', 'catalog', 'cat', 'contains'], ['Remove once', 'aabb', 'ab', 'remove'], ['Remove everywhere', 'banana', 'an', 'remove']];

export class TextTools {
    constructor(host) {
        host.innerHTML = simBox(`
            ${examples(TEXT_EXAMPLES)}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">${field('text', 'Text', 40)}${field('part', 'Look for', 20)}</div>
            <div class="flex flex-wrap gap-2" data-ui="tools"></div>
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div class="flex flex-wrap gap-1.5 min-h-[2.75rem]" data-ui="tiles"></div>
                <div class="flex flex-wrap items-center gap-3"><div data-ui="answer" class="text-base font-bold" aria-live="polite"></div><span data-ui="againBox">${button('data-ui="again"', 'Go through it once more')}</span></div>
            </div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        this.tools = new ChoiceRow(this.ui.tools, Object.entries(TOOLS), 'ends', () => this.draw());
        this.ui.text.oninput = () => this.draw();
        this.ui.part.oninput = () => this.draw();
        this.ui.again.onclick = () => {
            this.ui.text.value = this.ui.text.value.split(this.ui.part.value).join('');
            this.draw(true);
        };
        host.querySelectorAll('[data-example]').forEach(btn => { btn.onclick = () => this.load(Number(btn.dataset.example)); });
        this.load(0);
    }

    load(i) {
        const [, text, part, tool] = TEXT_EXAMPLES[i];
        this.ui.text.value = text;
        this.ui.part.value = part;
        this.tools.select(tool);
        this.draw();
    }

    draw(isAgain = false) {
        const text = this.ui.text.value;
        const part = this.ui.part.value;
        const tool = this.tools.value;
        // Which characters each tool actually looks at, and which ones match.
        const seen = new Set();
        const hit = new Set();
        const mark = (set, from, length) => { for (let i = from; i < from + length; i++) set.add(i); };
        let starts = [];
        if (part) {
            if (tool === 'starts') { mark(seen, 0, part.length); if (text.startsWith(part)) starts = [0]; }
            else if (tool === 'ends') { mark(seen, text.length - part.length, part.length); if (text.endsWith(part)) starts = [text.length - part.length]; }
            else {
                mark(seen, 0, text.length);
                for (let i = text.indexOf(part); i !== -1; i = text.indexOf(part, i + part.length)) {
                    starts.push(i);
                    if (tool === 'contains') break;
                }
            }
        }
        starts.forEach(i => mark(hit, i, part.length));
        this.ui.tiles.innerHTML = [...text].length === text.length
            ? text.split('').map((ch, i) => `<span class="px-2 py-1.5 rounded-md font-mono text-base font-bold ${hit.has(i) ? (tool === 'remove' ? 'bg-rose-700 text-white line-through' : 'bg-emerald-700 text-white') : seen.has(i) ? 'bg-slate-700 text-white' : 'bg-slate-900 text-slate-500'}">${ch === ' ' ? '␣' : escapeHtml(ch)}</span>`).join('')
            : `<span class="text-white">${escapeHtml(text)}</span>`;

        const result = part ? text.split(part).join('') : text;
        const found = starts.length > 0;
        this.ui.againBox.style.display = tool === 'remove' && found ? '' : 'none';
        if (!part) {
            this.ui.answer.innerHTML = '';
            this.ui.story.textContent = 'Type something to look for.';
            return;
        }
        if (tool === 'remove') {
            this.ui.answer.innerHTML = `<span class="text-slate-300">Result:</span> ${result ? mono(result, 'text-emerald-300') : '<span class="text-slate-400">(nothing left)</span>'}`;
            if (!found) this.ui.story.textContent = `${isAgain ? 'Now there is nothing left to remove. ' : ''}"${part}" does not appear, so the text stays as it is.`;
            else if (result.includes(part)) this.ui.story.textContent = `The function went through once and removed ${starts.length} ${starts.length === 1 ? 'match' : 'matches'}. The letters left over moved together and formed "${part}" again. It does not look back.`;
            else this.ui.story.textContent = `It removed ${starts.length} ${starts.length === 1 ? 'match' : 'matches'} in one pass, and none is left in the result.`;
            return;
        }
        this.ui.answer.innerHTML = found ? '<span class="text-emerald-300">True</span>' : '<span class="text-amber-200">False</span>';
        const ignored = text.length - seen.size;
        this.ui.story.textContent = tool === 'contains'
            ? `It looks through the whole text${found ? ' and stops at the first match' : ''}. ${found ? 'It does not mind what comes before or after.' : ''}`
            : `It looks only at the ${tool === 'starts' ? 'first' : 'last'} ${part.length} ${part.length === 1 ? 'character' : 'characters'}.${ignored > 0 ? ` The other ${ignored} could be anything, and the answer would be the same.` : ''}`;
    }
}

// =====================================================================
// 8. Decoding
// =====================================================================

const DECODE_EXAMPLES = [['my%20cat.png'], ['my%2520cat.png'], ['100%25'], ['photos%2Fcat.png'], ['a%252525b']];
const MAX_LAYERS = 4;

/** Decodes every valid code once. Anything that is not a valid code stays as it is. */
function decodeOnce(text) {
    try {
        return decodeURIComponent(text);
    } catch (e) {
        return text.replace(/%([0-7][0-9A-Fa-f])/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    }
}
const visible = text => escapeHtml(text).replace(/ /g, '<span class="text-amber-200">␣</span>').replace(/\0/g, '<span class="text-rose-300">∅</span>');

export class DecodeSim {
    constructor(host) {
        host.innerHTML = simBox(`
            ${field('input', 'Text as it was sent', 60)}
            ${examples(DECODE_EXAMPLES)}
            <div class="space-y-2" data-ui="layers" aria-live="polite"></div>
            <div class="flex flex-wrap gap-2">${button('data-ui="more"', 'Decode once', PRIMARY)}${button('data-ui="restart"', 'Start over')}</div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        this.ui.input.oninput = () => this.reset();
        this.ui.more.onclick = () => this.decode();
        this.ui.restart.onclick = () => this.reset();
        host.querySelectorAll('[data-example]').forEach(btn => {
            btn.onclick = () => {
                this.ui.input.value = DECODE_EXAMPLES[Number(btn.dataset.example)][0];
                this.reset();
            };
        });
        this.ui.input.value = 'my%2520cat.png';
        this.reset();
    }

    reset() {
        this.texts = [this.ui.input.value];
        this.ui.story.textContent = 'Decode it once, as a web server would. Then decode it again and compare.';
        this.draw();
    }

    decode() {
        const last = this.texts[this.texts.length - 1];
        const next = decodeOnce(last);
        if (next === last) {
            this.ui.story.textContent = 'There are no codes left, so decoding changes nothing.';
            return;
        }
        this.texts.push(next);
        this.draw();
        pop(this.ui.layers.lastElementChild);
        const codes = last.match(/%[0-9A-Fa-f]{2}/g) || [];
        const hasMore = decodeOnce(next) !== next;
        this.ui.story.textContent = `${[...new Set(codes)].map(code => `${code} became ${{ ' ': 'a space', '\0': 'a zero byte' }[decodeOnce(code)] || decodeOnce(code)}`).join(', ')}. ${hasMore ? 'What is left contains a code again, so another decode would change it once more.' : 'No codes are left.'}`;
        if (this.texts.length > MAX_LAYERS) this.ui.more.disabled = true;
    }

    draw() {
        this.ui.more.disabled = this.texts.length > MAX_LAYERS;
        const names = ['As sent', 'Decoded once', 'Decoded twice', 'Decoded three times', 'Decoded four times'];
        this.ui.layers.innerHTML = this.texts.map((text, i) => `
            <div class="grid grid-cols-1 sm:grid-cols-[11rem_1fr] gap-x-4 items-baseline p-3 rounded-xl bg-slate-950 border border-slate-800">
                <span class="text-sm text-slate-400">${names[i]}</span>
                <span class="font-mono font-bold text-base text-white break-all">${visible(text).replace(/%[0-9A-Fa-f]{2}/g, code => `<span class="text-cyan-300">${code}</span>`) || '<span class="text-slate-500">(empty)</span>'}</span>
            </div>`).join('');
    }
}

// =====================================================================
// 9. Where text ends
// =====================================================================

export class TextEndSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${field('first', 'First word', 6)}${field('second', 'Second word', 6)}</div>
            <div><div class="text-sm font-semibold text-slate-200 mb-2">Between them</div><div class="flex flex-wrap gap-2" data-ui="between"></div></div>
            <div><div class="text-sm font-semibold text-slate-200 mb-2">The bytes in memory</div><div class="flex flex-wrap gap-1.5 min-h-[4rem]" data-ui="bytes"></div></div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3" data-ui="readers" aria-live="polite"></div>
            ${storyBox()}`);
        this.ui = collectUi(host);
        this.between = new ChoiceRow(this.ui.between, [['', 'Nothing'], ['-', 'A dash'], ['0', 'The digit 0'], ['zero', 'A zero byte']], '', () => this.draw());
        this.ui.first.value = 'CAT';
        this.ui.second.value = 'DOG';
        this.ui.first.oninput = () => this.draw();
        this.ui.second.oninput = () => this.draw();
        this.draw();
    }

    draw() {
        const text = this.ui.first.value + (this.between.value === 'zero' ? '\0' : this.between.value) + this.ui.second.value;
        const bytes = [...new TextEncoder().encode(text)].slice(0, 40);
        const zero = bytes.indexOf(0);
        const chars = bytes.map(b => (b === 0 ? '∅' : b > 31 && b < 127 ? String.fromCharCode(b) : '·'));
        this.ui.bytes.innerHTML = chars.map((ch, i) => `
            <div class="w-11 py-1.5 rounded-lg text-center border ${bytes[i] === 0 ? 'bg-rose-900 border-rose-500' : zero !== -1 && i > zero ? 'bg-slate-900 border-slate-700 opacity-80' : 'bg-slate-800 border-slate-600'}">
                <div class="font-mono font-bold text-white">${ch === ' ' ? '␣' : escapeHtml(ch)}</div><div class="text-xs font-mono text-slate-300">${bytes[i]}</div>
            </div>`).join('');
        const reader = (title, note, seen) => `
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 min-w-0">
                <div class="text-sm font-semibold text-white">${title}</div><div class="text-xs text-slate-400 mb-2">${note}</div>
                <div class="font-mono font-bold text-lg text-emerald-300 break-all">${visible(seen) || '<span class="text-slate-500">(nothing)</span>'}</div>
            </div>`;
        const stopped = zero === -1 ? text : text.slice(0, text.indexOf('\0'));
        this.ui.readers.innerHTML = reader('Counts the length', `reads all ${bytes.length} bytes`, text)
            + reader('Stops at a zero byte', zero === -1 ? 'no zero inside, so it reads to the end' : `stops after ${zero} ${zero === 1 ? 'byte' : 'bytes'}`, stopped);
        this.ui.story.textContent = this.between.value === 'zero'
            ? 'The bytes are the same for both readers. The counting one sees everything. The other one believes the text ended at the zero.'
            : this.between.value === '0' ? 'The digit 0 is an ordinary character with the number 48. It does not end anything.'
            : 'Both readers agree. Now put a zero byte between the words.';
    }
}
