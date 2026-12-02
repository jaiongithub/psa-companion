/**
 * Path Traversal Module Configuration
 * Domain: Directory & Path Traversal
 * 6 progressive labs aligned with PortSwigger Academy, pairing plain-English explanations,
 * step-by-step ScenePlayer motion graphics, non-spoiler exploration probes, and stepped hints.
 */
import { safeUrlDecode, resolvePosixPath } from '../../engines/posix-vfs-engine.js?v=20261201a';
import {
    lab1DirectJoinScene,
    lab2AbsoluteBypassScene,
    lab3SinglePassStripScene,
    lab4DoubleDecodeScene,
    lab5PrefixCheckScene,
    lab6NullByteScene
} from '../../../assets/motion-graphics/path-cockpit-scenes.js?v=20261204a';

export const moduleMetadata = {
    slug: 'path-traversal',
    name: 'Directory & Path Traversal',
    tagline: 'Reading files outside a website\'s intended folder when paths are not checked safely',
    category: 'Server-Side Vulnerabilities',
    difficulty: 'PRACTITIONER',
    labCount: 6,
    commonMission: {
        title: 'Common Mission Objective',
        badge: 'ALL LABS',
        description: 'Escape the web images folder <code class="text-amber-300 bg-slate-950 px-1.5 py-0.5 rounded">/var/www/images/</code> and read:',
        targetPath: '/etc/passwd',
        targetLabel: 'TARGET FILE'
    }
};

export const fundamentals = {
    title: 'How Paths Work',
    subtitle: 'Core ideas you met on the Background page',
    pillars: [
        {
            number: '01',
            title: 'Text Gluing vs. Real Folders',
            color: 'text-sky-400',
            description: 'Apps often glue a folder name and user text together (for example <code>/var/www/images/</code> + your input). The operating system then walks each <code>..</code> move step by step, even if those moves walk out of the starting folder.'
        },
        {
            number: '02',
            title: 'The Archive Clerk Analogy',
            color: 'text-emerald-400',
            description: 'Imagine asking a clerk in a basement brochure room for a file, but writing "go up three flights of stairs, then open the staff office" on the slip. A careless clerk follows the directions literally instead of checking whether the file belongs in the basement.'
        },
        {
            number: '03',
            title: 'Stopping at the Root',
            color: 'text-amber-400',
            description: 'On Linux, <code>/</code> is the top folder with nothing above it. Stepping up with <code>..</code> while already at <code>/</code> stays right at <code>/</code> without an error, so extra <code>../</code> steps reliably land at the top.'
        }
    ]
};

export const labs = [
    {
        id: 'lab-1',
        number: '01',
        level: 'APPRENTICE',
        title: 'File path traversal, simple case',
        wsaUrl: 'https://portswigger.net/web-security/file-path-traversal/lab-simple',
        filterBadge: 'NO FILTER',
        backendFile: 'image_loader.py',
        storyChapter: 'Chapter 1: The Open Back Door',
        storyTitle: 'Direct Gluing With Zero Checks',
        objective: 'Read /etc/passwd even though the shop only expects a picture name inside /var/www/images/.',
        sandboxGoal: 'Read /etc/passwd',
        storyBridge: 'An online shop loads product photos using ?filename=218.png. To keep things simple, the developer glued whatever text arrives straight onto /var/www/images/ without checking where the final path ends up. Watch the step-by-step animation below, try a few small probes, and see how far you can climb.',
        defenderReaction: 'Dev Note: "The page only asks for filenames like 218.png. Why add extra checks?"',
        companionDialogue: {
            briefing: 'The app glues your input straight onto /var/www/images/. Check the folder tree on the left and figure out how many steps up reach /etc/passwd.',
            solved: 'Nice work! You climbed straight out of /var/www/images/ and read /etc/passwd. Now try the 2 quick questions below.',
            blocked: 'There are no filters here—if you did not reach /etc/passwd, check the Mutation Steps tab to see where your path landed!'
        },
        vulnerabilitySummary: 'The app glues the user-supplied filename straight onto /var/www/images/ and opens the result. It never checks whether parent-folder moves (..) walk out of the images folder.',
        labAnalogy: 'Handing a basement clerk a slip that says "walk out the door, go upstairs, and open the staff list" instead of giving a brochure name.',
        bullets: [
            'The server glues <code>filename</code> directly onto <code>/var/www/images/</code>.',
            'Each <code>../</code> tells the operating system to move up one parent folder.',
            'Look at how many folders deep <code>/var/www/images/</code> sits below <code>/</code> before aiming for your target.'
        ],
        scene: lab1DirectJoinScene,
        sceneCue: 'how gluing ../ onto /var/www/images/ lets the server walk out of the images folder into another one.',
        hints: [
            'Click the "../html/index.php" probe first to watch the tree marker step up out of "images" into "www" and over into "html".',
            'Count the folders between /var/www/images/ and the root /: images (1), www (2), var (3).',
            'Climb up three levels from /var/www/images/ to reach /, then add etc/passwd.'
        ],
        hint: 'Count the folders between /var/www/images/ and /, climb up with "../", then enter etc/passwd.',
        probes: [
            { label: '218.png', value: '218.png' },
            { label: '../', value: '../' },
            { label: '../html/index.php', value: '../html/index.php' },
            { label: 'missing.png', value: 'missing.png' }
        ],
        codeLines: [
            { num: 1, code: 'def get_image(request):', active: true },
            { num: 2, code: '    filename = url_decode(request.args.get("filename"))', active: true },
            { num: 3, code: '    # Glues input onto the folder with zero path checks', active: false, comment: true },
            { num: 4, code: '    full_path = "/var/www/images/" + filename', active: true },
            { num: 5, code: '    return os_read_file(full_path)', active: true }
        ],
        simulate: (rawInput) => {
            const decoded = safeUrlDecode(rawInput);
            const joined = '/var/www/images/' + decoded;
            const { canonical, traversalSteps } = resolvePosixPath(joined);

            return {
                steps: [
                    { label: '1. Decoded Input', value: decoded, highlight: decoded !== rawInput },
                    { label: '2. Filter Check', value: 'None (Direct pass-through)', status: 'bypassed' },
                    { label: '3. Glued Path', value: joined, highlight: true },
                    { label: '4. Final OS Path', value: canonical, isTarget: canonical === '/etc/passwd' }
                ],
                filterSummary: 'NO FILTER',
                joinedPath: joined,
                canonicalPath: canonical,
                traversalSteps,
                activeLines: [1, 2, 4, 5],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why does /var/www/images/../../../etc/passwd open /etc/passwd?',
                options: [
                    'The server redirects unknown images to /etc/',
                    'Each "../" steps up one folder (images → www → var → /)',
                    'A dot makes the server ignore /var/www/images/'
                ],
                correctIndex: 1,
                explanation: 'Three "../" steps climb out of images, www, and var to reach the root "/", then enter etc/passwd.'
            },
            {
                question: 'What happens on Linux if you include extra "../" steps past the root (such as 6 instead of 3)?',
                options: [
                    'The server crashes immediately',
                    'The browser rejects the URL with 400',
                    'Root "/" has no parent above it, so extra "../" simply stay at "/"'
                ],
                correctIndex: 2,
                explanation: 'On Linux, ".." at "/" stays at "/", so extra climbing steps safely land at root.'
            },
            {
                question: 'Which HTTP error often appears when a path lands on a folder instead of a file?',
                options: [
                    'HTTP 500 Internal Server Error (cannot read a folder as a file)',
                    'HTTP 201 Created',
                    'HTTP 304 Not Modified'
                ],
                correctIndex: 0,
                explanation: 'Trying to open a directory with a file-read function triggers an error (such as EISDIR), often returning 500.'
            },
            {
                question: 'What is the safest way for code to stop path traversal after building a path?',
                options: [
                    'Move the filename parameter into a POST request',
                    'Resolve the canonical real path and check that it still starts with the intended base folder',
                    'Replace spaces with underscores'
                ],
                correctIndex: 1,
                explanation: 'Canonicalizing collapses all ".." steps first so you can verify the final path stays inside the allowed folder.'
            },
            {
                question: 'Why do websites sometimes serve pictures via ?filename=218.png instead of a direct link?',
                options: [
                    'So backend code can check permissions, count downloads, or fetch files from private storage',
                    'Because browsers cannot show PNG images otherwise',
                    'To hide the page title'
                ],
                correctIndex: 0,
                explanation: 'Routing file downloads through code lets the app check access rules or fetch files outside the public web folder.'
            }
        ]
    },

    {
        id: 'lab-2',
        number: '02',
        level: 'PRACTITIONER',
        title: 'File path traversal, traversal sequences blocked with absolute path bypass',
        wsaUrl: 'https://portswigger.net/web-security/file-path-traversal/lab-absolute-path-bypass',
        filterBadge: 'BLOCKS ../',
        backendFile: 'image_loader.js',
        storyChapter: 'Chapter 2: The Locked Stairs, Open Elevator',
        storyTitle: 'Blocking Climbing Steps Only',
        objective: 'Read /etc/passwd now that the server blocks any input containing "../" or "..\\".',
        sandboxGoal: 'Read /etc/passwd',
        storyBridge: 'After Lab 1, the developer spotted "../" in the logs and rushed out a blocklist: if an input contains "../" or "..\\", return 403 Forbidden! At the same time, they switched from string gluing to path.resolve(). Look closely at Line 7 of the backend code and the animation below—what happens when a path starts with a leading slash instead of dots?',
        defenderReaction: 'Dev Note: "We block every ../ sequence now. Nobody can climb out of the images folder!"',
        companionDialogue: {
            briefing: 'Relative climbing with "../" is blocked with 403. Read Line 7 carefully: how does path.resolve() treat an input that starts at the root?',
            solved: 'Got it! Because your path started with "/", path.resolve() threw away /var/www/images/ and went straight to the file from root!',
            blocked: 'Blocked by Line 3! Your input contained "../". You cannot climb upward—think of a way to name the target directly without any "..".'
        },
        vulnerabilitySummary: 'The app blocks "../" and "..\\", stopping relative climbs. However, path.resolve() discards the base folder completely whenever the input starts with a leading slash "/", jumping straight from the computer\'s root.',
        labAnalogy: 'Locking the basement staircase while leaving the express elevator to every floor wide open.',
        bullets: [
            'Line 3 rejects any input containing <code>../</code> or <code>..\\</code> with 403 Forbidden.',
            'In Topic 5 of Background, you saw how <code>path.resolve(base, input)</code> treats an <strong>absolute path</strong>.',
            'When <code>input</code> begins with <code>/</code>, the base folder <code>/var/www/images/</code> is dropped completely.'
        ],
        scene: lab2AbsoluteBypassScene,
        sceneCue: 'what the guard blocks, and what happens to /var/www/images/ when an input begins with a slash.',
        hints: [
            'Test the "../html/index.php" probe to confirm Line 3 blocks any "../". Then test "/var/www/images/218.png".',
            'Notice that starting with "/" does not use "../" at all, so Line 3 lets it pass straight to path.resolve() on Line 7.',
            'Pass the exact absolute path of the target file starting with a leading "/".'
        ],
        hint: 'Avoid "../" completely. Pass an absolute path starting with "/".',
        probes: [
            { label: '218.png', value: '218.png' },
            { label: '../html/index.php', value: '../html/index.php' },
            { label: '/var/www/images/218.png', value: '/var/www/images/218.png' },
            { label: '/var/www/html/index.php', value: '/var/www/html/index.php' }
        ],
        codeLines: [
            { num: 1, code: 'function getImage(req, res) {', active: true },
            { num: 2, code: '  const filename = decodeURIComponent(req.query.filename);', active: true },
            { num: 3, code: '  if (filename.includes("../") || filename.includes("..\\\\")) {', active: true },
            { num: 4, code: '    return res.status(403).send("Blocked: Traversal sequence detected");', active: false },
            { num: 5, code: '  }', active: true },
            { num: 6, code: '  // Leading "/" makes path.resolve() discard the base folder', active: false, comment: true },
            { num: 7, code: '  const fullPath = path.resolve("/var/www/images/", filename);', active: true },
            { num: 8, code: '  return fs.readFileSync(fullPath);', active: true }
        ],
        simulate: (rawInput) => {
            const decoded = safeUrlDecode(rawInput);
            const hasTraversal = decoded.includes('../') || decoded.includes('..\\');

            if (hasTraversal) {
                return {
                    steps: [
                        { label: '1. Decoded Input', value: decoded },
                        { label: '2. Sequence Check', value: 'BLOCKED: Contains "../" pattern', status: 'blocked' },
                        { label: '3. Resolved Path', value: 'Execution halted at Line 4' },
                        { label: '4. Final OS Path', value: 'N/A (HTTP 403 Forbidden)' }
                    ],
                    filterSummary: 'BLOCKED (../)',
                    joinedPath: 'BLOCKED',
                    canonicalPath: null,
                    traversalSteps: [],
                    activeLines: [1, 2, 3, 4],
                    blocked: true,
                    blockReason: 'HTTP 403 Forbidden: Traversal sequence "../" detected by application filter.'
                };
            }

            const joined = decoded.startsWith('/') ? decoded : '/var/www/images/' + decoded;
            const { canonical, traversalSteps } = resolvePosixPath(joined);

            return {
                steps: [
                    { label: '1. Decoded Input', value: decoded },
                    { label: '2. Sequence Check', value: 'PASSED (No "../" found)', status: 'bypassed' },
                    { label: '3. path.resolve() Output', value: joined, highlight: decoded.startsWith('/') },
                    { label: '4. Final OS Path', value: canonical, isTarget: canonical === '/etc/passwd' }
                ],
                filterSummary: 'PASSED (NO ../)',
                joinedPath: joined,
                canonicalPath: canonical,
                traversalSteps,
                activeLines: [1, 2, 3, 5, 7, 8],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why does path.resolve("/var/www/images/", "/etc/passwd") ignore /var/www/images/?',
                options: [
                    'Because /etc/passwd has no file extension',
                    'Because a leading "/" tells path.resolve() the second path is absolute from root',
                    'Because the web server removes /var/www/images/ on every request'
                ],
                correctIndex: 1,
                explanation: 'Path resolve and join helpers treat a leading "/" as an absolute path, dropping earlier folder arguments.'
            },
            {
                question: 'How should code defend against both relative climbing and absolute path bypasses?',
                options: [
                    'Block "../" and "/" separately with string checks',
                    'Resolve the final canonical path first, then verify it starts with "/var/www/images/"',
                    'Convert the filename to lowercase'
                ],
                correctIndex: 1,
                explanation: 'Checking startsWith("/var/www/images/") AFTER canonicalizing defeats both ".." climbing and leading "/" resets.'
            },
            {
                question: 'Why do simple blocklist filters (like blocking "../") often fail?',
                options: [
                    'Blocklists only work on Windows',
                    'Other valid inputs (like leading "/" or encodings) can achieve the same effect without matching the blocked word',
                    'Blocklists slow down the database'
                ],
                correctIndex: 1,
                explanation: 'A blocklist only catches the exact pattern it knows about, missing alternative ways to name the same file.'
            },
            {
                question: 'In Python, what does os.path.join("/var/www/images/", "/etc/hosts") return?',
                options: [
                    '"/var/www/images/etc/hosts"',
                    '"/etc/hosts" (the leading "/" drops the base folder)',
                    'It raises an error'
                ],
                correctIndex: 1,
                explanation: 'Python\'s os.path.join behaves the same way: an absolute second part replaces the first.'
            },
            {
                question: 'Which design avoids letting users pass filesystem paths altogether?',
                options: [
                    'Using simple IDs (such as ?image=218) mapped to fixed filenames on the server',
                    'Encoding the filename in Base64',
                    'Switching from GET to POST'
                ],
                correctIndex: 0,
                explanation: 'Looking up an ID in a fixed table or database ensures user text never becomes part of a filesystem path.'
            }
        ]
    },

    {
        id: 'lab-3',
        number: '03',
        level: 'PRACTITIONER',
        title: 'File path traversal, traversal sequences stripped non-recursively',
        wsaUrl: 'https://portswigger.net/web-security/file-path-traversal/lab-sequences-stripped-non-recursively',
        filterBadge: 'STRIP ../ (1 PASS)',
        backendFile: 'sanitize.php',
        storyChapter: 'Chapter 3: The Single-Pass Shredder',
        storyTitle: 'Stripping "../" Once in One Sweep',
        objective: 'Read /etc/passwd even though the server deletes every "../" it sees in a single pass.',
        sandboxGoal: 'Read /etc/passwd',
        storyBridge: 'Smarting from Lab 2, the team rewrote the endpoint in PHP and added str_replace("../", "", $raw) to delete any "../" or "..\\" instead of using path.resolve(). Wait: str_replace() only sweeps through the text ONCE from left to right. Watch what happens when one "../" hides inside another.',
        defenderReaction: 'Dev Note: "I delete every ../ with str_replace(). Even if someone sends ../../../, it gets wiped clean!"',
        companionDialogue: {
            briefing: 'The shredder sweeps left-to-right once and deletes "../". What happens if you hide "../" inside extra dots and slashes so deleting the middle leaves a new "../" behind?',
            solved: 'Clean! The shredder cut out the middle and accidentally snapped the remaining characters into working "../" steps!',
            blocked: 'Wait—it looks like your "../" got wiped out. Check Mutation Steps (Step 2) to see what remained after str_replace()!'
        },
        vulnerabilitySummary: 'The app cleans input by removing "../" once in a single pass. If you wrap one "../" inside extra dots and slashes, deleting the inner "../" pulls the outer characters together into a fresh, active "../".',
        labAnalogy: 'Cutting the middle slice out of a folded ribbon—the two ends snap together into the exact pattern you wanted to remove.',
        bullets: [
            'Instead of blocking, Line 4 removes <code>../</code> once using <code>str_replace()</code>.',
            'A single pass reads left to right and never re-checks the string it just created.',
            'Try nesting characters around <code>../</code> and inspect <strong>Mutation Steps</strong> (Step 2) to see what survives.'
        ],
        scene: lab3SinglePassStripScene,
        sceneCue: 'what stays behind after the middle "../" drops out of "....//".',
        hints: [
            'Click the "../etc/hosts" probe and look at Mutation Steps Step 2: every "../" vanished, leaving just "etc/hosts".',
            'Now click "....//html/index.php" and check Step 2: removing the middle "../" from "....//" leaves ".." + "/" = "../"!',
            'Repeat that nested pattern enough times to climb out of /var/www/images/ (3 levels) and read /etc/passwd.'
        ],
        hint: 'Nest "../" inside extra dots and slashes (like ....//) so removing the inner "../" leaves a working "../" behind.',
        probes: [
            { label: '218.png', value: '218.png' },
            { label: '../etc/hosts', value: '../etc/hosts' },
            { label: '....//html/index.php', value: '....//html/index.php' },
            { label: '..././html/index.php', value: '..././html/index.php' }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: '$raw = urldecode($_GET["filename"]);', active: true },
            { num: 3, code: '// Removes "../" only once (single pass)', active: false, comment: true },
            { num: 4, code: '$sanitized = str_replace("../", "", $raw);', active: true },
            { num: 5, code: '$path = "/var/www/images/" . $sanitized;', active: true },
            { num: 6, code: 'readfile($path);', active: true }
        ],
        simulate: (rawInput) => {
            const decoded = safeUrlDecode(rawInput);
            const sanitized = decoded.replace(/\.\.\//g, '').replace(/\.\.\\/g, '');
            const joined = '/var/www/images/' + sanitized;
            const { canonical, traversalSteps } = resolvePosixPath(joined);

            let companionMessage = null;
            if (canonical !== '/etc/passwd' && decoded.includes('../') && !sanitized.includes('../')) {
                companionMessage = `The single-pass shredder erased your "../", leaving "${sanitized}". Watch the animation above to see how to make "../" survive Step 2!`;
            } else if (sanitized.includes('../') && canonical !== '/etc/passwd') {
                companionMessage = `Nice—your nested pattern survived Step 2 as "${sanitized}", resolving to ${canonical}! Now adjust the depth and target file.`;
            }

            return {
                steps: [
                    { label: '1. Decoded Input', value: decoded },
                    { label: '2. After str_replace()', value: sanitized, highlight: sanitized !== decoded, status: sanitized.includes('../') ? 'bypassed' : 'neutral' },
                    { label: '3. Glued Path', value: joined },
                    { label: '4. Final OS Path', value: canonical, isTarget: canonical === '/etc/passwd' }
                ],
                filterSummary: sanitized !== decoded ? 'STRIPPED (1 PASS)' : 'NO CHANGE',
                joinedPath: joined,
                canonicalPath: canonical,
                traversalSteps,
                activeLines: [1, 2, 4, 5, 6],
                blocked: false,
                companionMessage
            };
        },
        quizPool: [
            {
                question: 'What does a single-pass replace("../", "") turn "....//" into?',
                options: [
                    'An empty string ""',
                    '"../" (removing the middle "../" leaves the outer ".." and "/")',
                    '"...."'
                ],
                correctIndex: 1,
                explanation: 'In "....//", the middle 3 characters are "../". Deleting them leaves ".." + "/" = "../".'
            },
            {
                question: 'Would "..././" also survive a single-pass replace("../", "") filter?',
                options: [
                    'Yes — deleting the inner "../" leaves ".." + "/" = "../"',
                    'No — dots cannot sit between slashes',
                    'Only on Windows servers'
                ],
                correctIndex: 0,
                explanation: 'Both "....//" and "..././" collapse into "../" after one pass removes the inner "../".'
            },
            {
                question: 'Why is editing user input often riskier than rejecting bad input?',
                options: [
                    'String replacement uses too much memory',
                    'Removing substrings in place can accidentally create dangerous sequences that were not there before',
                    'PHP cannot repeat loops'
                ],
                correctIndex: 1,
                explanation: 'Mutating text can stitch remaining characters together into the very sequence you tried to strip.'
            },
            {
                question: 'If a developer loops str_replace("../", "") until none remain, is the app guaranteed safe?',
                options: [
                    'Yes, loops solve every path bug',
                    'No — alternate separators (such as "..\\") or URL encoding after the loop can still slip past',
                    'Yes, as long as the loop runs twice'
                ],
                correctIndex: 1,
                explanation: 'Even repeated stripping breaks if the attacker uses another separator or encoding; canonicalizing first and checking the prefix is the reliable fix.'
            },
            {
                question: 'In Mutation Steps, how can you tell your nested input beat the filter?',
                options: [
                    'Step 2 shows "../" appearing in the cleaned string',
                    'Step 1 shows a 404 error',
                    'The backend filename changes'
                ],
                correctIndex: 0,
                explanation: 'Seeing "../" alive in Step 2 proves the single-pass replace left a traversal step intact.'
            }
        ]
    },

    {
        id: 'lab-4',
        number: '04',
        level: 'PRACTITIONER',
        title: 'File path traversal, traversal sequences stripped with superfluous URL-decode',
        wsaUrl: 'https://portswigger.net/web-security/file-path-traversal/lab-sequences-stripped-with-superfluous-url-decode',
        filterBadge: '2X URL DECODE',
        backendFile: 'gateway_filter.java',
        storyChapter: 'Chapter 4: Two Decoders in a Row',
        storyTitle: 'Extra URL Decoding After the Guard',
        objective: 'Read /etc/passwd even though the front gate URL-decodes your input once and blocks "../".',
        sandboxGoal: 'Read /etc/passwd',
        storyBridge: 'The team placed a front gate in front of the app: it URL-decodes every parameter once and blocks any "../". Meanwhile, the Java controller behind the gate calls URLDecoder.decode() a SECOND time on its own! Remember what you saw in Background Topic 8 (Decoding Happens in Layers): what happens if you encode the percent sign itself?',
        defenderReaction: 'Dev Note: "Our front gate decodes the URL and blocks every ../. Nothing encoded can sneak past!"',
        companionDialogue: {
            briefing: 'Single URL-encoding (%2e%2e%2f) gets decoded by the front gate and blocked. Watch how two decoders handle a second layer of encoding!',
            solved: 'Bullseye! The front gate decoded once and saw harmless % codes; the app decoded a second time and restored "../"!',
            blocked: 'Caught at the front gate! After Pass 1 decoding, your input became literal "../". Add a second layer of encoding so Pass 1 leaves "%2e" intact!'
        },
        vulnerabilitySummary: 'The front server decodes the parameter once and checks for "../". Because backend code calls URLDecoder.decode() a second time afterward, double-URL-encoded dots and slashes survive the check and turn back into "../" right before reading the file.',
        labAnalogy: 'A double-wrapped parcel: security unwraps the outer paper and sees harmless symbols, then the clerk inside unwraps a second layer that reveals the real instruction.',
        bullets: [
            'Pass 1 (front gate) URL-decodes the query value before checking for <code>../</code>.',
            'Pass 2 (Line 6 in the app) calls <code>URLDecoder.decode()</code> again after the check has already passed.',
            'Encoding <code>%</code> as <code>%25</code> hides the dot/slash codes through Pass 1 and restores them in Pass 2.'
        ],
        scene: lab4DoubleDecodeScene,
        sceneCue: 'what %252e%252e%252f looks like after Pass 1 (at the guard) and after Pass 2 (in the app).',
        hints: [
            'Try the "%2e%2e%2fhtml/index.php" probe first: Pass 1 decodes it to "../html/index.php" and triggers 403.',
            'In hex, "." is %2e, "/" is %2f, and "%" itself is %25. So %252e decodes once to %2e, and a second time to ".".',
            'Double-encode three climbing steps using %252e%252e%252f, followed by etc/passwd.'
        ],
        hint: 'Pass 1 decodes %25 to %. Double-encode dots (%252e) and slashes (%252f) so Pass 2 restores "../".',
        probes: [
            { label: '218.png', value: '218.png' },
            { label: '%2e%2e%2fhtml/index.php', value: '%2e%2e%2fhtml/index.php' },
            { label: '%252e%252e%252fhtml/index.php', value: '%252e%252e%252fhtml/index.php' },
            { label: 'missing.png', value: 'missing.png' }
        ],
        codeLines: [
            { num: 1, code: 'String serverDecoded = webServer.urlDecode(rawParam); // Pass 1', active: true },
            { num: 2, code: 'if (serverDecoded.contains("../")) {', active: true },
            { num: 3, code: '    throw new SecurityException("403: Traversal blocked");', active: false },
            { num: 4, code: '}', active: true },
            { num: 5, code: '// Extra URL-decode after the guard already passed', active: false, comment: true },
            { num: 6, code: 'String appDecoded = URLDecoder.decode(serverDecoded, "UTF-8"); // Pass 2', active: true },
            { num: 7, code: 'return Files.readString(Paths.get("/var/www/images/" + appDecoded));', active: true }
        ],
        simulate: (rawInput) => {
            const pass1 = safeUrlDecode(rawInput);
            if (pass1.includes('../') || pass1.includes('..\\')) {
                return {
                    steps: [
                        { label: '1. Server Decode (Pass 1)', value: pass1 },
                        { label: '2. Front Guard Check', value: 'BLOCKED: Pass 1 contains "../"', status: 'blocked' },
                        { label: '3. App Decode (Pass 2)', value: 'Execution halted at Line 3' },
                        { label: '4. Final OS Path', value: 'N/A (HTTP 403 Forbidden)' }
                    ],
                    filterSummary: 'BLOCKED AT PASS 1',
                    joinedPath: 'BLOCKED',
                    canonicalPath: null,
                    traversalSteps: [],
                    activeLines: [1, 2, 3],
                    blocked: true,
                    blockReason: 'HTTP 403 Forbidden: Front guard detected "../" after Pass 1 URL-decoding.'
                };
            }

            const pass2 = safeUrlDecode(pass1);
            const joined = '/var/www/images/' + pass2;
            const { canonical, traversalSteps } = resolvePosixPath(joined);

            let companionMessage = null;
            if (pass2 !== pass1 && pass2.includes('../') && canonical !== '/etc/passwd') {
                companionMessage = `Your double-encoding slipped past the guard and decoded to "${pass2}" in Pass 2 (landing at ${canonical}). Now climb 3 levels to reach /etc/passwd!`;
            }

            return {
                steps: [
                    { label: '1. Server Decode (Pass 1)', value: pass1, highlight: pass1 !== rawInput },
                    { label: '2. Front Guard Check', value: 'PASSED (No literal "../" yet)', status: pass2.includes('../') ? 'bypassed' : 'neutral' },
                    { label: '3. App Decode (Pass 2)', value: pass2, highlight: pass2 !== pass1 },
                    { label: '4. Final OS Path', value: canonical, isTarget: canonical === '/etc/passwd' }
                ],
                filterSummary: pass2 !== pass1 ? '2X URL DECODED' : 'PASSED',
                joinedPath: joined,
                canonicalPath: canonical,
                traversalSteps,
                activeLines: [1, 2, 4, 6, 7],
                blocked: false,
                companionMessage
            };
        },
        quizPool: [
            {
                question: 'Why does single-encoding (%2e%2e%2f) get blocked when the front server decodes before checking?',
                options: [
                    '%2e is not a valid code',
                    'Pass 1 turns %2e%2e%2f into "../" before the guard inspects it',
                    'URL decoding only works on POST requests'
                ],
                correctIndex: 1,
                explanation: 'Because Pass 1 decodes single-encoded characters before the check runs, the guard sees plain "../".'
            },
            {
                question: 'What does "%252e" become after the FIRST URL-decode pass?',
                options: [
                    '"." (a single dot)',
                    '"%2e" (%25 becomes "%", leaving "2e" beside it)',
                    '"25."'
                ],
                correctIndex: 1,
                explanation: '%25 is the percent sign. Pass 1 turns %252e into %2e, and Pass 2 turns %2e into ".".'
            },
            {
                question: 'What causes double-decoding bugs in real web apps?',
                options: [
                    'A front server or framework decodes the URL once, and app code calls URL-decode a second time',
                    'Using HTTPS instead of HTTP',
                    'Storing files in PNG format'
                ],
                correctIndex: 0,
                explanation: 'When the framework already decodes parameters, calling URL-decode again inside a controller decodes twice.'
            },
            {
                question: 'When must security path checks run?',
                options: [
                    'Before any decoding',
                    'After all decoding and path tidying are finished, right before opening the file',
                    'Only inside browser JavaScript'
                ],
                correctIndex: 1,
                explanation: 'Checks must inspect the exact final path after every decoding and normalization step.'
            },
            {
                question: 'What is the hex URL code for a forward slash "/"?',
                options: [
                    '%2f (double-encoded as %252f)',
                    '%5c',
                    '%00'
                ],
                correctIndex: 0,
                explanation: 'ASCII 0x2F is "/", so single-encoded is %2f and double-encoded is %252f.'
            }
        ]
    },

    {
        id: 'lab-5',
        number: '05',
        level: 'PRACTITIONER',
        title: 'File path traversal, validation of start of path',
        wsaUrl: 'https://portswigger.net/web-security/file-path-traversal/lab-validate-start-of-path',
        filterBadge: 'PREFIX CHECK',
        backendFile: 'media_controller.go',
        storyChapter: 'Chapter 5: The Front-Door Bouncer',
        storyTitle: 'Checking Only How the Path Begins',
        objective: 'Read /etc/passwd now that the server refuses any path that does not start with "/var/www/images/".',
        sandboxGoal: 'Read /etc/passwd',
        storyBridge: 'The team switched to a Go service that expects the full path in ?filename=/var/www/images/218.png. Their new rule says: the input MUST begin with "/var/www/images/" or return 403. Look closely at Line 4 and Line 7 of the backend code: does strings.HasPrefix() tidy up ".." before checking?',
        defenderReaction: 'Dev Note: "Every request must begin with /var/www/images/. There is no way to ask for anything outside!"',
        companionDialogue: {
            briefing: 'Line 4 checks only the beginning of the text. Give the bouncer the start it wants, then think about what happens afterward.',
            solved: 'Clean breakout! The text started with /var/www/images/ to satisfy the bouncer, and then walked right back out with "../"!',
            blocked: 'Blocked at Line 4: the text did not begin with "/var/www/images/". Start with the required prefix first!'
        },
        vulnerabilitySummary: 'The app checks that the raw input begins with /var/www/images/, but forgets to tidy (canonicalize) the path before checking. An input can start with /var/www/images/ and immediately climb out afterward.',
        labAnalogy: 'A guard who only checks that you walk in through the main front door, and never notices if you walk straight back out the side exit.',
        bullets: [
            'Normal requests pass the full path, such as <code>/var/www/images/218.png</code>.',
            'Line 4 uses <code>strings.HasPrefix()</code> on the <strong>raw</strong> text before resolving any <code>..</code>.',
            'In Background Topic 7, you saw that "starts with" looks only at the beginning of a string.'
        ],
        scene: lab5PrefixCheckScene,
        sceneCue: 'the bouncer looking only at the green prefix while the red tail walks right past.',
        hints: [
            'Test the "/var/www/images/218.png" probe and the "/var/www/images/../html/index.php" probe to see Line 4 approve both.',
            'A path starting with /var/www/images/ satisfies Line 4 no matter what comes after that slash.',
            'Begin your input with /var/www/images/, then add enough "../" steps to reach /etc/passwd.'
        ],
        hint: 'Keep /var/www/images/ at the very start so Line 4 passes, then climb back out afterward.',
        probes: [
            { label: '/var/www/images/218.png', value: '/var/www/images/218.png' },
            { label: '../html/index.php', value: '../html/index.php' },
            { label: '/var/www/images/../html/index.php', value: '/var/www/images/../html/index.php' },
            { label: '/var/www/images/missing.png', value: '/var/www/images/missing.png' }
        ],
        codeLines: [
            { num: 1, code: 'func serveMedia(filename string) ([]byte, error) {', active: true },
            { num: 2, code: '    decoded := urlDecode(filename)', active: true },
            { num: 3, code: '    // Prefix checked BEFORE tidying ".."', active: false, comment: true },
            { num: 4, code: '    if !strings.HasPrefix(decoded, "/var/www/images/") {', active: true },
            { num: 5, code: '        return nil, errors.New("403: Invalid base directory")', active: false },
            { num: 6, code: '    }', active: true },
            { num: 7, code: '    return os.ReadFile(decoded)', active: true }
        ],
        simulate: (rawInput) => {
            const decoded = safeUrlDecode(rawInput);
            const hasValidPrefix = decoded.startsWith('/var/www/images/');

            if (!hasValidPrefix) {
                return {
                    steps: [
                        { label: '1. Decoded Input', value: decoded },
                        { label: '2. Prefix Check', value: 'BLOCKED: Must start with "/var/www/images/"', status: 'blocked' },
                        { label: '3. Input Path', value: 'Execution halted at Line 5' },
                        { label: '4. Final OS Path', value: 'N/A (HTTP 403 Forbidden)' }
                    ],
                    filterSummary: 'PREFIX MISMATCH',
                    joinedPath: 'BLOCKED',
                    canonicalPath: null,
                    traversalSteps: [],
                    activeLines: [1, 2, 4, 5],
                    blocked: true,
                    blockReason: 'HTTP 403 Forbidden: Path must begin with "/var/www/images/".'
                };
            }

            const { canonical, traversalSteps } = resolvePosixPath(decoded);
            let companionMessage = null;
            if (canonical !== '/etc/passwd' && !canonical.startsWith('/var/www/images/')) {
                companionMessage = `You kept the prefix and walked out to ${canonical}! Now keep climbing up to reach /etc/passwd.`;
            }

            return {
                steps: [
                    { label: '1. Decoded Input', value: decoded },
                    { label: '2. Prefix Check', value: 'PASSED: Starts with "/var/www/images/"', status: canonical.startsWith('/var/www/images/') ? 'neutral' : 'bypassed' },
                    { label: '3. Raw Path Passed to OS', value: decoded },
                    { label: '4. Final OS Path', value: canonical, isTarget: canonical === '/etc/passwd' }
                ],
                filterSummary: 'PREFIX VALID',
                joinedPath: decoded,
                canonicalPath: canonical,
                traversalSteps,
                activeLines: [1, 2, 4, 6, 7],
                blocked: false,
                companionMessage
            };
        },
        quizPool: [
            {
                question: 'What is wrong with checking strings.HasPrefix(input, "/var/www/images/") before tidying the path?',
                options: [
                    'HasPrefix ignores capital letters on Linux',
                    'A path can begin with "/var/www/images/" and still step back out using "../" afterward',
                    'Users can change constants in Go'
                ],
                correctIndex: 1,
                explanation: 'Prefix checks only work when run AFTER tidying all "." and ".." steps into the canonical path.'
            },
            {
                question: 'What clue in normal traffic suggests a site checks the start of the path?',
                options: [
                    'Normal links already pass a full path like ?filename=/var/www/images/218.png',
                    'The server returns 200 on empty values',
                    'The site uses HTTPS'
                ],
                correctIndex: 0,
                explanation: 'Seeing full folder paths in normal requests is a common sign that the backend validates the leading directory.'
            },
            {
                question: 'Even after tidying a path, why should you check startsWith("/var/www/images/") with the trailing slash?',
                options: [
                    'Without the trailing slash, "/var/www/images_private/key" would wrongly match "/var/www/images"',
                    'Linux paths must always end with a slash',
                    'Trailing slashes make files load faster'
                ],
                correctIndex: 0,
                explanation: 'A sibling folder whose name shares the same prefix would slip past a check that omits the trailing "/".'
            },
            {
                question: 'What does tidying "/var/www/images/../../../etc/passwd" produce?',
                options: [
                    '"/var/www/images/etc/passwd"',
                    '"/etc/passwd"',
                    'An empty string'
                ],
                correctIndex: 1,
                explanation: 'Canonicalizing resolves all three ".." moves first, revealing "/etc/passwd" so the prefix check catches it.'
            },
            {
                question: 'Why does os.ReadFile() open /etc/passwd even though the string started with /var/www/images/?',
                options: [
                    'The operating system follows each folder and ".." step from left to right',
                    'The OS skips the first 16 characters of every path',
                    'Go deletes "/var/www/images/" automatically'
                ],
                correctIndex: 0,
                explanation: 'The OS walks into var → www → images, then steps up three times on ".." back to "/" and opens etc/passwd.'
            }
        ]
    },

    {
        id: 'lab-6',
        number: '06',
        level: 'PRACTITIONER',
        title: 'File path traversal, validation of file extension with null byte bypass',
        wsaUrl: 'https://portswigger.net/web-security/file-path-traversal/lab-validate-file-extension-null-byte-bypass',
        filterBadge: 'NULL BYTE %00',
        backendFile: 'legacy_image.c / php',
        storyChapter: 'Chapter 6: Two Ways of Reading the End',
        storyTitle: 'Extension Check vs. Zero-Byte Stop',
        objective: 'Read /etc/passwd even though the server requires every filename to end with ".png".',
        sandboxGoal: 'Read /etc/passwd',
        storyBridge: 'Final lab! The developers added a strict ending rule: the filename MUST end with ".png". At first glance, that sounds unbeatable—"/etc/passwd" ends in "d", not ".png"! But this legacy server checks the ending using length-counted strings, then opens the file with C code that stops at the first zero byte (remember Background Topic 9: Where Text Ends!).',
        defenderReaction: 'Dev Note: "Every request must end with .png. Secret files do not end in .png—case closed!"',
        companionDialogue: {
            briefing: 'Line 2 checks that the string ends with ".png". Recall Background Topic 9: what byte makes C file functions stop reading early?',
            solved: 'Total mastery! The ending check saw ".png", while the C file opener stopped at the zero byte and read /etc/passwd!',
            blocked: 'Blocked at Line 2: the filename did not end with ".png". Make sure the very end of your input is ".png"!'
        },
        vulnerabilitySummary: 'The app checks that the decoded filename ends with ".png". In older C-backed runtimes, a zero byte (%00 in a URL, decoded to 0x00) marks the end of a string in memory. Placing a zero byte before ".png" satisfies the ending check while making the OS stop before ".png".',
        labAnalogy: 'Writing the real address first, then an invisible "stop reading here" mark, followed by ".png" just for the inspector at the door.',
        bullets: [
            'Line 2 checks only the tail of the decoded string: it must end with <code>.png</code>.',
            'As shown in Background Topic 9, C functions stop reading text at a <strong>zero byte</strong> (<code>0</code>).',
            'Sending <code>%00</code> in the URL decodes to a zero byte on Line 1—test what happens with and without it!'
        ],
        scene: lab6NullByteScene,
        sceneCue: 'where the extension check looks versus where C fopen() stops reading.',
        hints: [
            'Try the "../../../etc/passwd.png" probe first: Line 2 passes, but the OS looks for a nonexistent file literally named "passwd.png".',
            'You need the string to end in ".png" for Line 2, yet make the C file opener stop right after "passwd".',
            'Put %00 between your target path and ".png" so Line 1 decodes it to a zero byte.'
        ],
        hint: 'Traverse to the file, then put a URL-encoded zero byte (%00) right before ".png".',
        probes: [
            { label: '218.png', value: '218.png' },
            { label: '../../../etc/hosts', value: '../../../etc/hosts' },
            { label: '../../../etc/passwd.png', value: '../../../etc/passwd.png' },
            { label: '../../../etc/hosts%00.png', value: '../../../etc/hosts%00.png' }
        ],
        codeLines: [
            { num: 1, code: '$filename = urldecode($_GET["filename"]); // %00 becomes 0x00', active: true },
            { num: 2, code: 'if (!str_ends_with($filename, ".png")) {', active: true },
            { num: 3, code: '    die("403: Only .png files allowed");', active: false },
            { num: 4, code: '}', active: true },
            { num: 5, code: '// C-level fopen() stops reading at the first 0x00 zero byte', active: false, comment: true },
            { num: 6, code: 'FILE *fp = fopen(concat("/var/www/images/", filename), "r");', active: true }
        ],
        simulate: (rawInput) => {
            const decoded = safeUrlDecode(rawInput);
            const endsWithPng = decoded.endsWith('.png');

            if (!endsWithPng) {
                return {
                    steps: [
                        { label: '1. Decoded Input', value: decoded.replace(/\0/g, '\\0') },
                        { label: '2. Extension Check', value: 'BLOCKED: Does not end with ".png"', status: 'blocked' },
                        { label: '3. C Zero-Byte Stop', value: 'Execution halted at Line 3' },
                        { label: '4. Final OS Path', value: 'N/A (HTTP 403 Forbidden)' }
                    ],
                    filterSummary: 'EXT BLOCKED',
                    joinedPath: 'BLOCKED',
                    canonicalPath: null,
                    traversalSteps: [],
                    activeLines: [1, 2, 3],
                    blocked: true,
                    blockReason: 'HTTP 403 Forbidden: Filename must end with ".png".'
                };
            }

            const nullIndex = decoded.indexOf('\0');
            const cStringInput = nullIndex !== -1 ? decoded.slice(0, nullIndex) : decoded;
            const joined = '/var/www/images/' + cStringInput;
            const { canonical, traversalSteps } = resolvePosixPath(joined);

            let companionMessage = null;
            if (nullIndex === -1 && canonical.endsWith('/etc/passwd.png')) {
                companionMessage = 'Line 2 approved ".png", so the OS looked for a file literally called "/etc/passwd.png" and returned 404! How can you make C stop before ".png"?';
            }

            return {
                steps: [
                    { label: '1. Decoded Input', value: decoded.replace(/\0/g, '\\0') },
                    { label: '2. Extension Check', value: 'PASSED: Ends with ".png"', status: nullIndex !== -1 ? 'bypassed' : 'neutral' },
                    { label: '3. OS Sees (Stopped at \\0)', value: joined, highlight: nullIndex !== -1 },
                    { label: '4. Final OS Path', value: canonical, isTarget: canonical === '/etc/passwd' }
                ],
                filterSummary: nullIndex !== -1 ? 'NULL TRUNCATED' : 'EXT VALID',
                joinedPath: joined,
                canonicalPath: canonical,
                traversalSteps,
                activeLines: [1, 2, 4, 6],
                blocked: false,
                companionMessage
            };
        },
        quizPool: [
            {
                question: 'Why can appending %00.png bypass an endsWith(".png") check on older systems?',
                options: [
                    'Because %00 turns .png into a folder',
                    'The extension check counts length and sees ".png" at the end, while C stops reading at the zero byte (0x00)',
                    'Linux ignores file endings inside /etc/'
                ],
                correctIndex: 1,
                explanation: 'Length-counted strings read all the way to ".png", whereas null-terminated C strings halt at the zero byte.'
            },
            {
                question: 'How did modern languages (such as PHP 5.3.4+ and modern Java) fix null-byte path tricks?',
                options: [
                    'They remove %00 silently',
                    'They reject any file path containing a zero byte with an error before calling the OS',
                    'They encrypt all filenames'
                ],
                correctIndex: 1,
                explanation: 'Modern runtimes check for zero bytes in paths and refuse the call immediately.'
            },
            {
                question: 'What happens if you send ../../../etc/passwd.png WITHOUT a zero byte?',
                options: [
                    'The OS deletes .png automatically',
                    'The OS looks for a file literally named "passwd.png" in /etc/, returning 404 Not Found',
                    'The server crashes'
                ],
                correctIndex: 1,
                explanation: 'Without the zero byte, ".png" stays part of the filename, and no file called passwd.png exists.'
            },
            {
                question: 'Why must the zero byte be written as %00 in a web address?',
                options: [
                    'A raw 0 byte cannot be typed cleanly in an HTTP request line, so %00 carries it until URL-decoding runs',
                    '%00 travels faster over HTTPS',
                    'Browsers turn spaces into %00'
                ],
                correctIndex: 0,
                explanation: '%00 safely carries byte 0x00 across HTTP until the backend\'s url-decoder turns it back into 0.'
            },
            {
                question: 'What general mistake makes this bypass possible?',
                options: [
                    'The checker and the file-opening code disagree about where the text ends',
                    'Using a GET request instead of POST',
                    'Storing photos in /var/www/images/'
                ],
                correctIndex: 0,
                explanation: 'Whenever two parts of a program read the same input by different rules, the check can see one thing and the OS another.'
            }
        ]
    }
];
