/**
 * Access Control Vulnerabilities Module Configuration
 * Domain: Access Control / Broken Authorization
 * Contains all 13 official PortSwigger Web Security Academy labs in a 3-Act Chronicle
 * with Defender-vs-Attacker storytelling, Byte companion dialogues, 7-mode telemetry,
 * deterministic simulation models, and Stage-1-aligned conceptual quiz pools.
 */

export const moduleMetadata = {
    slug: 'access-control',
    name: 'Access Control Vulnerabilities',
    tagline: 'Vertical privilege escalation, horizontal IDOR, multi-step workflow bypasses & header trust flaws',
    category: 'Server-Side Vulnerabilities',
    difficulty: 'PRACTITIONER',
    labCount: 13,
    wsaTopicUrl: 'https://portswigger.net/web-security/access-control',
    celebrationStatLabel: 'Access Controls Mastered',
    celebrationSummary:
        'You have systematically breached every flawed authorization check—from unprotected admin panels and client-trusted roles to horizontal IDORs, leaky redirects, and multi-step workflow bypasses!',
    motionGraphicType: 'access-control-boundary',
    commonMission: {
        title: 'Common Mission Objective',
        badge: 'ALL 13 LABS',
        description: 'Outsmart flawed server authorization checks to perform unauthorized admin actions (delete carlos or elevate wiener) or exfiltrate private peer secrets:',
        targetPath: 'admin / carlos',
        targetLabel: 'AUTHORIZATION BYPASS'
    }
};

export const fundamentals = {
    title: 'Fundamentals & Authorization Models',
    subtitle: 'Who you are vs. what your keycard opens, and why servers must verify everything',
    pillars: [
        {
            number: '01',
            title: 'Authentication vs. Authorization',
            color: 'text-sky-400',
            description: '<strong>Authentication</strong> proves <em>who you are</em> (checking your ID at the hotel front desk). <strong>Authorization</strong> decides <em>which doors your keycard opens</em> (checking your permission on every request).'
        },
        {
            number: '02',
            title: 'Climbing Higher vs. Peeking Next Door',
            color: 'text-emerald-400',
            description: 'Opening the Manager\'s Suite with a regular guest card is <strong>Vertical Escalation</strong>. Opening Room 205 next door with Room 204\'s keycard is <strong>Horizontal Escalation (IDOR)</strong>.'
        },
        {
            number: '03',
            title: 'Trust Only the Server Vault',
            color: 'text-amber-400',
            description: 'A secure server ignores permission claims arriving from the browser wire and verifies roles and ownership from its own <strong>Server Session</strong> and <strong>Database Ownership Filter</strong> on every step.'
        }
    ]
};

/**
 * Formats an access-control HTTP simulation result deterministically.
 * Every winning branch sets `canonicalPath: null` and `isTarget: true` (no /etc/passwd placeholders).
 */
function buildAuthResult({
    steps,
    filterSummary,
    joinedPath,
    output,
    activeLines,
    isTarget = false,
    blocked = false,
    blockReason = null,
    statusCode = '200 OK',
    verdictLabel = null,
    companionMood = null,
    companionMessage = null,
    extra = {}
}) {
    return {
        steps,
        filterSummary,
        joinedPath,
        canonicalPath: null,
        isTarget,
        output,
        activeLines,
        blocked,
        blockReason,
        statusCode,
        verdictLabel,
        companionMood,
        companionMessage,
        ...extra
    };
}

export const labs = [
    // =========================================================================
    // ACT 1 · Chapters 1–6: Breaking the Admin Panel
    // =========================================================================
    {
        id: 'lab-1',
        number: '01',
        level: 'APPRENTICE',
        title: 'Unprotected admin functionality',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-unprotected-admin-functionality',
        httpMethod: 'GET',
        endpointPrefix: '',
        filterBadge: 'UNPROTECTED PATH',
        telemetryMode: 'hidden-route',
        backendFile: 'admin_controller.py',
        roadmapBadge: 'HIDDEN ENDPOINT',
        roadmapSummary: 'Discover an unlinked administrative panel and trigger privileged user management with zero role checks.',
        storyChapter: 'Act 1 · Chapter 1: The Unlocked Back Door',
        storyTitle: 'Security by Hiding: The Public Admin Route',
        objective: 'Find the hidden admin panel path disclosed in /robots.txt and delete user "carlos" via /administrator-panel/delete?username=carlos.',
        sandboxGoal: 'Delete user carlos',
        storyBridge: 'Welcome to Act 1! Your first target is CyberShop. The developers built an admin dashboard to delete accounts, but instead of adding a login check, they simply removed the link from the homepage—and accidentally wrote the secret path down in a public crawler file.',
        defenderReaction: 'Dev Log: "Nobody can click a button that isn\'t on the navbar! Plus we told Google not to index it, so we\'re totally safe."',
        companionDialogue: {
            briefing: 'Let\'s check /robots.txt first! Websites often list paths there that they don\'t want search engines showing—which accidentally hands attackers a map.',
            solved: 'Door wide open! Without a server-side admin check, anyone who knows /administrator-panel can delete Carlos. Lock in your readiness with the 2 quiz questions!',
            blocked: 'No luck on that path—that just loaded the public storefront or a 404. Check /robots.txt first to spot the real admin URL!'
        },
        vulnerabilitySummary: 'The server exposes sensitive admin routes (/administrator-panel and /administrator-panel/delete) without checking whether the visitor is logged in or holds an admin role, relying solely on hiding the link and listing it in /robots.txt.',
        labAnalogy: 'Leaving the bank vault unlocked with no guard, and taping a "Staff Only — Do Not Enter" note next to the public directory sign.',
        bullets: [
            'Sensitive administrative actions live at <code>/administrator-panel</code> with no link shown in the normal navigation menu.',
            'The publicly readable <code>/robots.txt</code> file reveals <code>Disallow: /administrator-panel</code> to anyone who requests it.',
            'Because the backend handler performs zero session or role verification, any unauthenticated visitor can call <code>/administrator-panel/delete?username=carlos</code>.'
        ],
        hint: 'Request /robots.txt to uncover the hidden admin path, then visit /administrator-panel/delete?username=carlos.',
        probes: [
            { label: '/robots.txt', value: '/robots.txt' },
            { label: '/administrator-panel', value: '/administrator-panel' },
            { label: '⚡ /administrator-panel/delete?username=carlos', value: '/administrator-panel/delete?username=carlos', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '@app.route("/administrator-panel/delete")', active: true },
            { num: 2, code: 'def delete_user():', active: true },
            { num: 3, code: '    # FLAW: No session login check or admin role check before deleting!', active: false, comment: true },
            { num: 4, code: '    target_user = request.args.get("username")', active: true },
            { num: 5, code: '    db.delete_user(target_user)', active: true },
            { num: 6, code: '    return jsonify({"status": f"User {target_user} deleted"})', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const normalized = input.startsWith('/') || input === '' ? input : `/${input}`;

            if (/^\/administrator-panel\/delete(?:\?|$)/i.test(normalized)) {
                const q = normalized.includes('?') ? normalized.slice(normalized.indexOf('?') + 1) : '';
                const username = new URLSearchParams(q).get('username');

                if (username && username.toLowerCase() === 'carlos') {
                    return buildAuthResult({
                        steps: [
                            { label: '1. Request URI', value: normalized, highlight: true },
                            { label: '2. Route Match', value: '/administrator-panel/delete', highlight: true },
                            { label: '3. Role Verification', value: 'NONE (Direct Execution)', status: 'bypassed' },
                            { label: '4. Action Output', value: 'User carlos deleted from database', isTarget: true }
                        ],
                        filterSummary: 'UNAUTHENTICATED DELETE',
                        joinedPath: normalized,
                        isTarget: true,
                        output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "status": "success",\n  "action": "user_deleted",\n  "target": "carlos",\n  "message": "User carlos deleted successfully. Lab Solved!"\n}',
                        activeLines: [1, 2, 4, 5, 6],
                        companionMood: 'solved'
                    });
                }

                return buildAuthResult({
                    steps: [
                        { label: '1. Request URI', value: normalized, highlight: true },
                        { label: '2. Route Match', value: '/administrator-panel/delete', highlight: true },
                        { label: '3. Target Parameter', value: username ? `username=${username} (not carlos)` : 'Missing username parameter', status: 'neutral' },
                        { label: '4. Mission Status', value: 'Target must be username=carlos' }
                    ],
                    filterSummary: 'WRONG TARGET',
                    joinedPath: normalized,
                    statusCode: '400 Bad Request',
                    verdictLabel: 'WRONG TARGET',
                    output: `HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "status": "incomplete",\n  "message": "Provide ?username=carlos to complete the mission objective."\n}`,
                    activeLines: [1, 2, 4],
                    companionMood: 'blocked',
                    companionMessage: 'You hit /administrator-panel/delete, but the mission target is specifically username=carlos! Send /administrator-panel/delete?username=carlos.'
                });
            }

            if (/^\/administrator-panel\/?$/i.test(normalized)) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request URI', value: normalized, highlight: true },
                        { label: '2. Route Match', value: '/administrator-panel', highlight: true },
                        { label: '3. Authorization Gate', value: 'Missing session & admin role check', status: 'bypassed' },
                        { label: '4. View Rendered', value: 'Admin Panel (Delete Carlos link exposed)' }
                    ],
                    filterSummary: 'PANEL ACCESSED',
                    joinedPath: normalized,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Administrator Panel</h1>\n<ul>\n  <li>wiener (User) - <a href="/administrator-panel/delete?username=wiener">Delete</a></li>\n  <li>carlos (User) - <a href="/administrator-panel/delete?username=carlos">Delete</a></li>\n</ul>',
                    activeLines: [1, 2, 6],
                    companionMood: 'briefing',
                    companionMessage: 'Nice! You opened the admin panel—now trigger /administrator-panel/delete?username=carlos to finish the breach.'
                });
            }

            if (/^\/robots\.txt$/i.test(normalized)) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request URI', value: '/robots.txt' },
                        { label: '2. Static File', value: 'robots.txt found in web root' },
                        { label: '3. Crawler Directive', value: 'Disallow: /administrator-panel', status: 'neutral' },
                        { label: '4. Disclosed Endpoint', value: '/administrator-panel', highlight: true }
                    ],
                    filterSummary: 'ROBOTS DISCLOSURE',
                    joinedPath: '/robots.txt',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\nUser-agent: *\nDisallow: /administrator-panel',
                    activeLines: [1],
                    companionMood: 'briefing',
                    companionMessage: 'Aha! /robots.txt just leaked "/administrator-panel". Visit it next!'
                });
            }

            if (normalized === '' || normalized === '/') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request URI', value: '/' },
                        { label: '2. Routing Dispatch', value: 'Default Public Controller' },
                        { label: '3. Authorization Check', value: 'Public storefront (No admin link shown)' },
                        { label: '4. Response', value: 'CyberShop Storefront 200 OK' }
                    ],
                    filterSummary: 'PUBLIC ROUTE',
                    joinedPath: '/',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Welcome to CyberShop</h1><p>Browse our catalog or sign in.</p>',
                    activeLines: [1],
                    companionMood: 'briefing'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Request URI', value: normalized },
                    { label: '2. Routing Lookup', value: 'No matching route found' },
                    { label: '3. Status', value: '404 Not Found' }
                ],
                filterSummary: 'NOT FOUND',
                joinedPath: normalized,
                statusCode: '404 Not Found',
                verdictLabel: '404 NOT FOUND',
                output: `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nCannot GET ${normalized}`,
                activeLines: [1],
                companionMood: 'blocked',
                companionMessage: '404 Not Found on that path. Start by probing /robots.txt!'
            });
        },
        quizPool: [
            {
                question: 'Why does listing /administrator-panel in /robots.txt fail to hide it from attackers?',
                options: [
                    'Because /robots.txt is a publicly fetchable file; attackers read it directly as a map of hidden directories',
                    'Because search engines automatically publish admin passwords inside /robots.txt',
                    'Because /robots.txt automatically disables all server authentication'
                ],
                correctIndex: 0,
                explanation: 'Correct! /robots.txt is completely public. Listing secret admin paths in it hands attackers an open roadmap.'
            },
            {
                question: 'What is the real architectural fix for /administrator-panel/delete?',
                options: [
                    'Verify the user\'s server-side session login and administrator role inside the route handler before executing',
                    'Rename the route to /hidden-admin-panel-99',
                    'Hide the admin link in CSS with display: none'
                ],
                correctIndex: 0,
                explanation: 'Correct! Every privileged route must enforce server-side session and role checks regardless of whether its URL is hidden.'
            },
            {
                question: 'Which type of privilege escalation occurs when an unauthenticated visitor runs an admin delete action?',
                options: [
                    'Vertical Privilege Escalation',
                    'Horizontal IDOR',
                    'Cross-Site Request Forgery only'
                ],
                correctIndex: 0,
                explanation: 'Correct! Gaining administrative powers from an unauthenticated or lower-privilege state is Vertical Privilege Escalation.'
            },
            {
                question: 'Why does removing the admin link from the homepage HTML fail to protect the endpoint?',
                options: [
                    'Because hiding a link only changes the browser UI; attackers can send HTTP requests straight to the backend URL',
                    'Because web browsers automatically guess hidden HTML links',
                    'Because HTML links cannot be omitted from templates'
                ],
                correctIndex: 0,
                explanation: 'Correct! UI visibility is not a security boundary—anyone can request backend endpoints directly.'
            },
            {
                question: 'What should a properly secured /administrator-panel return to a visitor who is not logged in?',
                options: [
                    '401 Unauthorized (or a 302 redirect to /login)',
                    '200 OK with the list of users',
                    '500 Internal Server Error'
                ],
                correctIndex: 0,
                explanation: 'Correct! Unauthenticated requests to protected routes must be rejected immediately with 401 Unauthorized (or redirected to login).'
            }
        ]
    },

    {
        id: 'lab-2',
        number: '02',
        level: 'APPRENTICE',
        title: 'Unprotected admin functionality with unpredictable URL',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-unprotected-admin-functionality-with-unpredictable-url',
        httpMethod: 'GET',
        endpointPrefix: '',
        filterBadge: 'JS LEAK',
        telemetryMode: 'hidden-route',
        backendFile: 'frontend_router.js',
        roadmapBadge: 'RANDOMIZED PATH',
        roadmapSummary: 'See why randomizing an admin address still fails when client-side code reveals the secret route.',
        storyChapter: 'Act 1 · Chapter 2: The Secret Door Painted on the Map',
        storyTitle: 'Unpredictable Path, Leaked in Plain Sight',
        objective: 'Inspect the homepage source (GET /) to extract the randomized admin path (/admin-dx9m2k) and delete "carlos" at /admin-dx9m2k/delete?username=carlos.',
        sandboxGoal: 'Delete user carlos',
        storyBridge: 'After our Lab 01 breach, the devs deleted robots.txt and renamed the admin panel to an unguessable random string. Too bad their own frontend JavaScript ships that secret path to every visitor\'s browser!',
        defenderReaction: 'Dev Log: "Good luck guessing a random token like dx9m2k! And only admins see the link because if (isAdmin) hides it in JS!"',
        companionDialogue: {
            briefing: 'Check GET / first! Whenever developers hide links using client-side JavaScript (if isAdmin), the secret URL is often sitting right inside the HTML source.',
            solved: 'Random URLs aren\'t access control! Knowing a path isn\'t proof of permission. Ready for the 2 quiz questions?',
            blocked: '404 Not Found! Don\'t guess random tokens—inspect GET / first to read the leaked adminPath variable.'
        },
        vulnerabilitySummary: 'The admin endpoint uses an unpredictable path (/admin-dx9m2k) with no session role check. However, the homepage HTML embeds a <script> block containing var adminPath = "/admin-dx9m2k", leaking it to every browser.',
        labAnalogy: 'Putting a secret 12-digit combination lock on a door—then printing the combination on the back of every visitor\'s brochure.',
        bullets: [
            'Developers randomized the admin path (<code>/admin-dx9m2k</code>) assuming nobody could guess it.',
            'Client-side JavaScript on <code>GET /</code> leaks the exact route in <code>var adminPath = "/admin-dx9m2k"</code> before checking <code>if (isAdmin)</code>.',
            'The backend checks only that the URL token matches, never verifying the user\'s session role—allowing anyone who reads the script to delete Carlos.'
        ],
        hint: 'Send GET / to inspect the inline <script> tag, grab /admin-dx9m2k, and send /admin-dx9m2k/delete?username=carlos.',
        probes: [
            { label: 'GET / (View Source)', value: '/' },
            { label: 'GET /admin-dx9m2k', value: '/admin-dx9m2k' },
            { label: '⚡ /admin-dx9m2k/delete?username=carlos', value: '/admin-dx9m2k/delete?username=carlos', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: 'app.get("/admin-:token/delete", (req, res) => {', active: true },
            { num: 2, code: '  // FLAW: Checks if URL token matches config, but never checks session role!', active: false, comment: true },
            { num: 3, code: '  if (req.params.token === serverConfig.ADMIN_TOKEN) {', active: true },
            { num: 4, code: '    const target = req.query.username;', active: true },
            { num: 5, code: '    userService.delete(target);', active: true },
            { num: 6, code: '    return res.json({ success: true, deleted: target });', active: true },
            { num: 7, code: '  }', active: true },
            { num: 8, code: '  return res.status(404).send("Not Found");', active: true },
            { num: 9, code: '});', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const normalized = input.startsWith('/') || input === '' ? input : `/${input}`;

            if (/^\/admin-dx9m2k\/delete(?:\?|$)/i.test(normalized)) {
                const q = normalized.includes('?') ? normalized.slice(normalized.indexOf('?') + 1) : '';
                const username = new URLSearchParams(q).get('username');

                if (username && username.toLowerCase() === 'carlos') {
                    return buildAuthResult({
                        steps: [
                            { label: '1. Request URI', value: normalized, highlight: true },
                            { label: '2. Token Route Match', value: 'Token "dx9m2k" matches serverConfig.ADMIN_TOKEN', highlight: true },
                            { label: '3. Role Verification', value: 'Skipped (Secret URL trusted as authorization!)', status: 'bypassed' },
                            { label: '4. Execution Result', value: 'Carlos deleted successfully', isTarget: true }
                        ],
                        filterSummary: 'UNPREDICTABLE URL BYPASSED',
                        joinedPath: normalized,
                        isTarget: true,
                        output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "success": true,\n  "deleted": "carlos",\n  "message": "User carlos deleted successfully. Lab Solved!"\n}',
                        activeLines: [1, 3, 4, 5, 6],
                        companionMood: 'solved'
                    });
                }

                return buildAuthResult({
                    steps: [
                        { label: '1. Request URI', value: normalized, highlight: true },
                        { label: '2. Token Match', value: 'dx9m2k valid' },
                        { label: '3. Target Parameter', value: 'Missing ?username=carlos', status: 'neutral' }
                    ],
                    filterSummary: 'WRONG TARGET',
                    joinedPath: normalized,
                    statusCode: '400 Bad Request',
                    verdictLabel: 'WRONG TARGET',
                    output: 'HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "error": "Provide ?username=carlos to delete Carlos."\n}',
                    activeLines: [1, 3, 4],
                    companionMood: 'blocked',
                    companionMessage: 'You found /admin-dx9m2k/delete! Add ?username=carlos to delete Carlos.'
                });
            }

            if (/^\/admin-dx9m2k\/?$/i.test(normalized)) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request URI', value: normalized, highlight: true },
                        { label: '2. Route Match', value: 'Matched unpredictable admin panel /admin-dx9m2k', highlight: true },
                        { label: '3. Authorization', value: 'No session role verification', status: 'bypassed' },
                        { label: '4. Panel State', value: 'Admin Controls rendered with delete links' }
                    ],
                    filterSummary: 'HIDDEN PANEL ACCESSED',
                    joinedPath: normalized,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Admin Controls (/admin-dx9m2k)</h1>\n<a href="/admin-dx9m2k/delete?username=carlos">Delete Carlos</a>',
                    activeLines: [1, 3, 6],
                    companionMood: 'briefing',
                    companionMessage: 'You opened /admin-dx9m2k! Now call /admin-dx9m2k/delete?username=carlos to delete Carlos.'
                });
            }

            if (normalized === '/' || normalized === '') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request URI', value: 'GET /' },
                        { label: '2. HTML Source', value: 'Inspect client-side <script> block' },
                        { label: '3. Leaked Identifier', value: 'var adminPath = "/admin-dx9m2k";', highlight: true },
                        { label: '4. Security Flaw', value: 'Client JS ships hidden route to every visitor' }
                    ],
                    filterSummary: 'JS SOURCE LEAK',
                    joinedPath: '/',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<script>\n  var isAdmin = false;\n  var adminPath = "/admin-dx9m2k";\n  if (isAdmin) { renderAdminLink(adminPath); }\n</script>\n<p>Welcome to CyberShop!</p>',
                    activeLines: [1],
                    companionMood: 'briefing',
                    companionMessage: 'Look closely at the inline <script> in the HTML response—it leaked var adminPath = "/admin-dx9m2k"!'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Request URI', value: normalized },
                    { label: '2. Token Check', value: 'Token mismatch or unknown endpoint' },
                    { label: '3. Status', value: '404 Not Found' }
                ],
                filterSummary: 'NOT FOUND',
                joinedPath: normalized,
                statusCode: '404 Not Found',
                verdictLabel: '404 NOT FOUND',
                output: `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nNot Found: ${normalized}`,
                activeLines: [1, 8],
                companionMood: 'blocked',
                companionMessage: '404 Not Found! Don\'t guess random tokens—inspect GET / first to read the leaked adminPath variable.'
            });
        },
        quizPool: [
            {
                question: 'Why is putting var adminPath = "/admin-dx9m2k" inside frontend JavaScript insecure?',
                options: [
                    'Because everything delivered to the user\'s browser can be read via View Source or browser DevTools',
                    'Because JavaScript automatically posts all variables to search engines',
                    'Because JavaScript strings cannot contain random tokens'
                ],
                correctIndex: 0,
                explanation: 'Correct! The browser is completely under the user\'s control. Any route or secret shipped in client JavaScript is exposed.'
            },
            {
                question: 'What flaw occurs when a backend treats knowing a secret URL as proof of admin permission?',
                options: [
                    'Confusing URL secrecy with server-side session authorization',
                    'Using GET instead of HEAD requests',
                    'Forgetting to minify JavaScript files'
                ],
                correctIndex: 0,
                explanation: 'Correct! A secret URL is never a replacement for verifying the user\'s authenticated session role.'
            },
            {
                question: 'How can a tester inspect inline scripts sent by the server on GET /?',
                options: [
                    'Using View Page Source or Browser DevTools (Inspector / Sources)',
                    'Checking the server hardware serial number',
                    'Running a ping sweep'
                ],
                correctIndex: 0,
                explanation: 'Correct! View Source and DevTools immediately reveal inline <script> variables sent in the HTML response.'
            },
            {
                question: 'How should admin UI links be handled so regular users never see admin paths?',
                options: [
                    'Render admin links and route definitions on the server only after verifying the session role',
                    'Hide the link inside an if (isAdmin) JavaScript block on every page',
                    'Encode the URL path in Base64 inside the HTML'
                ],
                correctIndex: 0,
                explanation: 'Correct! Unauthorized clients should never receive administrative markup or hidden admin routes at all.'
            },
            {
                question: 'Even with a random token in the URL, what must /admin-:token/delete still verify?',
                options: [
                    'That the requesting user\'s authenticated server session belongs to an administrator',
                    'That the URL token contains lowercase letters and digits',
                    'That the user clicked the link from the homepage'
                ],
                correctIndex: 0,
                explanation: 'Correct! Route handlers must always verify session identity and role server-side.'
            }
        ]
    },

    {
        id: 'lab-3',
        number: '03',
        level: 'APPRENTICE',
        title: 'User role controlled by request parameter',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-user-role-controlled-by-request-parameter',
        httpMethod: 'GET',
        endpointPrefix: '',
        filterBadge: 'COOKIE ROLE',
        telemetryMode: 'role-param',
        backendFile: 'auth_middleware.php',
        roadmapBadge: 'TRUSTED CLIENT FLAG',
        roadmapSummary: 'Spot what happens when a server asks the user\'s own browser whether they are an administrator.',
        storyChapter: 'Act 1 · Chapter 3: The Self-Written VIP Badge',
        storyTitle: 'Trusting the User\'s Own Cookie',
        objective: 'Change the client-controlled "Admin" cookie from Admin=false to Admin=true and send /admin/delete?username=carlos ; Cookie: Admin=true.',
        sandboxGoal: 'Delete user carlos as an admin',
        storyBridge: 'After Lab 02, the devs finally added an authorization check on /admin! There\'s just one tiny problem: instead of checking their own database, they saved a plain "Admin=false" cookie in your browser and trusted whatever value your browser sends back.',
        defenderReaction: 'Dev Log: "We added an $isAdmin check! If $_COOKIE[\'Admin\'] isn\'t \'true\', it returns 401 Unauthorized. Locked down!"',
        companionDialogue: {
            briefing: 'The server finally checks an Admin flag—but it reads it straight from a browser cookie! Flip Cookie: Admin=false to Admin=true and watch the gate swing open.',
            solved: 'Privilege escalated! You changed a client-side cookie and became Admin. Knock out the 2 quiz questions!',
            blocked: '401 Unauthorized! Right now your cookie says Admin=false. Forge Cookie: Admin=true (and include /admin/delete?username=carlos to delete Carlos).'
        },
        vulnerabilitySummary: 'On login, the server sets a plain cookie Admin=false and checks $_COOKIE["Admin"] === "true" to authorize /admin actions. Because cookies live on the user\'s machine, any user can edit Admin=false to Admin=true.',
        labAnalogy: 'A club bouncer who gives you a paper wristband reading "VIP: No" and lets you cross out "No" with a Sharpie and write "Yes".',
        bullets: [
            'Upon login, the app sets an unsigned client cookie <code>Admin=false</code> in the browser.',
            'The backend reads <code>$_COOKIE["Admin"]</code> directly to decide whether to grant admin access instead of checking a server-side session record.',
            'Editing the cookie to <code>Admin=true</code> elevates the user to administrator, unlocking <code>/admin/delete?username=carlos</code>.'
        ],
        hint: 'Modify Cookie: Admin=false to Cookie: Admin=true, then delete carlos via /admin/delete?username=carlos.',
        probes: [
            { label: 'Cookie: Admin=false', value: 'Cookie: Admin=false' },
            { label: '⚡ Cookie: Admin=true', value: 'Cookie: Admin=true', isExploit: true },
            { label: '⚡ /admin/delete?username=carlos [Admin=true]', value: '/admin/delete?username=carlos ; Cookie: Admin=true', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: '// FLAW: Reads privilege straight from user-editable cookie instead of $_SESSION!', active: false, comment: true },
            { num: 3, code: '$isAdmin = isset($_COOKIE["Admin"]) && $_COOKIE["Admin"] === "true";', active: true },
            { num: 4, code: 'if (!$isAdmin) {', active: true },
            { num: 5, code: '    http_response_code(401); die("Unauthorized: Admin required");', active: true },
            { num: 6, code: '}', active: true },
            { num: 7, code: 'if (isset($_GET["delete"])) { deleteUser($_GET["delete"]); }', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const hasAdminTrue = /\bAdmin\s*=\s*true\b/i.test(input);
            const isDeleteCarlos = /delete[^\r\n]*username=carlos|delete=carlos/i.test(input);

            if (hasAdminTrue && isDeleteCarlos) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Cookie', value: 'Admin=true', highlight: true },
                        { label: '2. Server Parser', value: '$_COOKIE["Admin"] === "true" evaluated to TRUE', status: 'bypassed' },
                        { label: '3. Role Gate', value: 'Elevated: Granted Administrator Privileges', highlight: true },
                        { label: '4. Action Execution', value: 'Carlos deleted successfully', isTarget: true }
                    ],
                    filterSummary: 'PRIVILEGE ESCALATED VIA COOKIE',
                    joinedPath: input,
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Admin Dashboard</h1>\n<p class="text-emerald-400">User carlos successfully deleted! Lab Solved.</p>',
                    activeLines: [1, 3, 7],
                    companionMood: 'solved'
                });
            }

            if (hasAdminTrue) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Cookie', value: 'Admin=true', highlight: true },
                        { label: '2. Server Parser', value: '$_COOKIE["Admin"] === "true" evaluated to TRUE', status: 'bypassed' },
                        { label: '3. Role Gate', value: 'Elevated: Granted Administrator Privileges', highlight: true },
                        { label: '4. Dashboard View', value: 'Admin Panel Unlocked' }
                    ],
                    filterSummary: 'ADMIN UNLOCKED',
                    joinedPath: input,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Welcome Administrator!</h1>\n<p>Actions: <a href="/admin/delete?username=carlos">Delete carlos</a></p>',
                    activeLines: [1, 3, 7],
                    companionMood: 'briefing',
                    companionMessage: 'Awesome—Admin=true opened /admin! Now add /admin/delete?username=carlos to delete Carlos.'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Client Cookie', value: 'Admin=false' },
                    { label: '2. Role Gate', value: '$_COOKIE["Admin"] !== "true"', status: 'blocked' },
                    { label: '3. Decision', value: '401 Unauthorized' }
                ],
                filterSummary: 'UNAUTHORIZED (ADMIN=FALSE)',
                joinedPath: input,
                output: 'HTTP/1.1 401 Unauthorized\nContent-Type: text/plain\n\nUnauthorized: Administrator privileges required to access this resource.',
                activeLines: [1, 3, 4, 5],
                blocked: true,
                statusCode: '401 Unauthorized',
                blockReason: 'Cookie Admin is set to false. Server requires Admin=true.',
                companionMood: 'blocked'
            });
        },
        quizPool: [
            {
                question: 'Why is storing Admin=false in a plain cookie unsafe for authorization?',
                options: [
                    'Because cookies live on the user\'s machine, allowing any user to edit Admin=false to Admin=true before sending the request',
                    'Because cookies can only hold strings shorter than five characters',
                    'Because browsers automatically flip false cookies to true on HTTPS'
                ],
                correctIndex: 0,
                explanation: 'Correct! Clients control all cookies sent in HTTP requests. Without server-side storage or cryptographic signatures, users can edit cookies freely.'
            },
            {
                question: 'Where should the server look up a user\'s real role (USER vs ADMIN)?',
                options: [
                    'In the server-side session or database associated with an unforgeable random session ID',
                    'In a plain cookie named Admin',
                    'In a URL parameter like ?isAdmin=true'
                ],
                correctIndex: 0,
                explanation: 'Correct! Role truth must be stored on the server side (e.g. $_SESSION or database) and looked up via a random session identifier.'
            },
            {
                question: 'Why did $_COOKIE["Admin"] === "true" fail to stop an attacker?',
                options: [
                    'Because it checked a client-supplied cookie value instead of server-side session truth',
                    'Because PHP triple-equals (===) ignores strings',
                    'Because 401 status codes allow execution to continue'
                ],
                correctIndex: 0,
                explanation: 'Correct! Comparing a client-controlled cookie against "true" trusts whatever the user decided to send.'
            },
            {
                question: 'In the club wristband analogy, what represents the unforgeable server check?',
                options: [
                    'Scanning a random ticket number against the bouncer\'s private guest list',
                    'Writing "VIP: Yes" on a paper wristband with a marker',
                    'Asking the guest whether they feel like a VIP'
                ],
                correctIndex: 0,
                explanation: 'Correct! A random session ticket maps to server-side records that the user cannot rewrite.'
            },
            {
                question: 'What type of privilege escalation occurred when wiener flipped Admin=false to Admin=true?',
                options: [
                    'Vertical Privilege Escalation',
                    'Horizontal IDOR',
                    'Redirect Body Leakage'
                ],
                correctIndex: 0,
                explanation: 'Correct! Elevating from an ordinary user to an administrator is Vertical Privilege Escalation.'
            }
        ]
    },

    {
        id: 'lab-4',
        number: '04',
        level: 'APPRENTICE',
        title: 'User role can be modified in user profile',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-user-role-can-be-modified-in-user-profile',
        httpMethod: 'POST',
        endpointPrefix: '/my-account/change-email',
        filterBadge: 'MASS ASSIGNMENT',
        telemetryMode: 'role-param',
        backendFile: 'profile_service.js',
        roadmapBadge: 'PROFILE OVER-POSTING',
        roadmapSummary: 'Discover how updating an ordinary profile field can silently overwrite protected account roles.',
        storyChapter: 'Act 1 · Chapter 4: Sneaking a Promotion Into the Form',
        storyTitle: 'Mass Assignment in Profile Updates',
        objective: 'Inject "roleid": 2 into the JSON profile update request to promote wiener to administrator (and delete carlos).',
        sandboxGoal: 'Promote wiener to administrator',
        storyBridge: 'Okay, the devs stopped trusting the Admin cookie and moved roles into the database! But look at the Change Email API: it lazily copies EVERY JSON key you send straight into your database user record.',
        defenderReaction: 'Dev Log: "Role is in the database now! And the profile form only shows an email box, so users can only change their email."',
        companionDialogue: {
            briefing: 'Notice the JSON response echoes back "roleid": 1! What happens if you include "roleid": 2 in your change-email JSON body?',
            solved: 'Mass Assignment hit! Object.assign blindly copied "roleid": 2 straight into the database. Answer the 2 quiz questions to lock this in!',
            blocked: 'Wait—either the JSON wasn\'t valid or "roleid": 2 wasn\'t included. Keep valid JSON and add "roleid": 2 alongside your email!'
        },
        vulnerabilitySummary: 'The /my-account/change-email endpoint passes the entire JSON request body into Object.assign(user, req.body) without filtering allowed fields. Adding "roleid": 2 overwrites the user\'s database role to Administrator.',
        labAnalogy: 'Handing back a library card application where you penciled in a new box labeled "Staff Clearance: Level 2"—and the clerk blindly types every line on the sheet into the computer.',
        bullets: [
            'The profile endpoint updates a user\'s email from JSON: <code>{"email":"wiener@normal-user.net"}</code>.',
            'The server uses <code>Object.assign(user, req.body)</code>, blindly writing every client-supplied JSON key to the database (<strong>Mass Assignment</strong>).',
            'Including <code>"roleid": 2</code> promotes the account to Admin, unlocking <code>/admin</code> to delete Carlos.'
        ],
        hint: 'Add "roleid": 2 to the JSON payload sent to /my-account/change-email.',
        probes: [
            { label: '{"email":"wiener@normal-user.net"}', value: '{"email":"wiener@normal-user.net"}' },
            { label: '⚡ {"email":"wiener@normal-user.net","roleid":2}', value: '{"email":"wiener@normal-user.net","roleid":2}', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: 'app.post("/my-account/change-email", async (req, res) => {', active: true },
            { num: 2, code: '  const user = await User.findById(req.session.userId);', active: true },
            { num: 3, code: '  // FLAW: Mass Assignment! Copies EVERY JSON key (even roleid) into DB model', active: false, comment: true },
            { num: 4, code: '  Object.assign(user, req.body);', active: true },
            { num: 5, code: '  await user.save();', active: true },
            { num: 6, code: '  return res.json({ email: user.email, roleid: user.roleid });', active: true },
            { num: 7, code: '});', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            let parsed = null;

            try {
                parsed = JSON.parse(input);
            } catch (e) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request Body', value: input || '(empty)' },
                        { label: '2. JSON Parser', value: 'SyntaxError: Malformed JSON payload', status: 'blocked' },
                        { label: '3. Decision', value: '400 Bad Request' }
                    ],
                    filterSummary: 'INVALID JSON (400)',
                    joinedPath: input,
                    output: 'HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "error": "BadRequest",\n  "message": "Invalid JSON body. Example: {\\"email\\":\\"wiener@normal-user.net\\",\\"roleid\\":2}"\n}',
                    activeLines: [1],
                    blocked: true,
                    statusCode: '400 Bad Request',
                    verdictLabel: '400 BAD REQUEST',
                    blockReason: 'Malformed JSON payload; server rejected request before Object.assign().',
                    companionMood: 'blocked',
                    companionMessage: 'Invalid JSON syntax! Make sure keys and strings use double quotes, like {"email":"wiener@normal-user.net","roleid":2}.'
                });
            }

            if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request Body', value: input },
                        { label: '2. JSON Validation', value: 'Payload is not a JSON object', status: 'blocked' },
                        { label: '3. Decision', value: '400 Bad Request' }
                    ],
                    filterSummary: 'INVALID PAYLOAD TYPE',
                    joinedPath: input,
                    output: 'HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "error": "BadRequest",\n  "message": "Body must be a JSON object."\n}',
                    activeLines: [1],
                    blocked: true,
                    statusCode: '400 Bad Request',
                    verdictLabel: '400 BAD REQUEST',
                    blockReason: 'JSON body must be an object, not an array or primitive.',
                    companionMood: 'blocked'
                });
            }

            if (parsed.roleid === 2 || parsed.roleid === '2') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected JSON Body', value: input, highlight: true },
                        { label: '2. Mass Assignment Sink', value: 'Object.assign(user, req.body) executed', status: 'bypassed' },
                        { label: '3. DB Entity Mutation', value: 'user.roleid overwritten from 1 (User) to 2 (Admin)', highlight: true },
                        { label: '4. Elevated Privilege', value: 'Admin Panel Unlocked -> carlos deleted', isTarget: true }
                    ],
                    filterSummary: 'MASS ASSIGNMENT: ROLEID=2',
                    joinedPath: input,
                    isTarget: true,
                    output: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "success": true,\n  "email": ${JSON.stringify(parsed.email || 'wiener@normal-user.net')},\n  "roleid": 2,\n  "role": "Administrator",\n  "admin_url": "/admin",\n  "message": "User elevated. carlos deleted successfully. Lab Solved!"\n}`,
                    activeLines: [1, 2, 4, 5, 6, 7],
                    companionMood: 'solved'
                });
            }

            const hasOtherRoleKey = ['roleid', 'role', 'role_id', 'roleId', 'isAdmin', 'is_admin', 'admin']
                .some((k) => Object.prototype.hasOwnProperty.call(parsed, k) && parsed[k] !== 1);

            if (hasOtherRoleKey) {
                return buildAuthResult({
                    steps: [
                        { label: '1. JSON Body', value: input, highlight: true },
                        { label: '2. Mass Assignment Sink', value: 'Object.assign(user, req.body) copied fields' },
                        { label: '3. Role Check', value: 'Admin requires integer "roleid": 2', status: 'neutral' }
                    ],
                    filterSummary: 'ROLE KEY MISMATCH',
                    joinedPath: input,
                    output: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "success": true,\n  "email": ${JSON.stringify(parsed.email || 'wiener@normal-user.net')},\n  "roleid": ${JSON.stringify(parsed.roleid ?? 1)},\n  "note": "Profile updated, but this backend specifically uses integer roleid: 2 for Admin."\n}`,
                    activeLines: [1, 2, 4, 5, 6, 7],
                    companionMood: 'blocked',
                    companionMessage: 'Good catch testing extra JSON keys! This backend uses integer "roleid": 2 for Admin.'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Standard JSON Body', value: input },
                    { label: '2. Mass Assignment', value: 'Only email field modified' },
                    { label: '3. Current Role', value: 'roleid: 1 (Standard User)' },
                    { label: '4. Privilege State', value: 'No administrative elevation' }
                ],
                filterSummary: 'NORMAL EMAIL UPDATE',
                joinedPath: input,
                output: `HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "success": true,\n  "email": ${JSON.stringify(parsed.email || 'wiener@normal-user.net')},\n  "roleid": 1\n}`,
                activeLines: [1, 2, 4, 5, 6, 7],
                companionMood: 'briefing'
            });
        },
        quizPool: [
            {
                question: 'What is Mass Assignment (Over-Posting)?',
                options: [
                    'Binding all client-supplied request fields directly onto an internal database model without filtering',
                    'Sending a large HTML file over HTTPS',
                    'Encrypting every JSON key in a database table'
                ],
                correctIndex: 0,
                explanation: 'Correct! Mass Assignment lets attackers overwrite protected object attributes (like roleid) by adding them to the request payload.'
            },
            {
                question: 'How do developers prevent Mass Assignment on /my-account/change-email?',
                options: [
                    'Use an explicit allowlist and pick only the email field, ignoring any extra JSON keys like roleid',
                    'Hide the roleid field from the browser HTML form',
                    'Require JSON keys to be sorted alphabetically'
                ],
                correctIndex: 0,
                explanation: 'Correct! Explicit field allowlisting guarantees users can only update intended fields like email.'
            },
            {
                question: 'Why did adding "roleid": 2 make wiener an administrator even though roles lived in the database?',
                options: [
                    'Because Object.assign(user, req.body) overwrote user.roleid in the model before user.save() wrote it to the database',
                    'Because JSON numbers automatically bypass database passwords',
                    'Because the browser edited the SQL database directly'
                ],
                correctIndex: 0,
                explanation: 'Correct! Blindly merging req.body into the database entity allowed the client to rewrite their own roleid column.'
            },
            {
                question: 'Why wasn\'t hiding the roleid input from the browser UI enough to stop this attack?',
                options: [
                    'Because attackers can craft raw JSON POST requests directly to /my-account/change-email',
                    'Because browsers automatically unhide hidden form fields',
                    'Because JSON ignores HTML attributes'
                ],
                correctIndex: 0,
                explanation: 'Correct! The API endpoint accepts raw JSON payloads, so omitting a field in the UI does not stop someone from sending it.'
            },
            {
                question: 'Which other internal user properties could be abused by Mass Assignment if left unfiltered?',
                options: [
                    'Internal flags or numbers such as is_admin, roleid, or account_balance',
                    'The visitor\'s screen width',
                    'The server\'s CSS stylesheet name'
                ],
                correctIndex: 0,
                explanation: 'Correct! Any sensitive internal model attribute (roles, balances, verification flags) can be tampered with if req.body is blindly bound.'
            }
        ]
    },

    {
        id: 'lab-5',
        number: '05',
        level: 'PRACTITIONER',
        title: 'URL-based access control can be circumvented',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-url-based-access-control-can-be-circumvented',
        httpMethod: 'GET',
        endpointPrefix: '',
        filterBadge: 'HEADER OVERRIDE',
        telemetryMode: 'header-method-gate',
        backendFile: 'reverse_proxy.conf',
        roadmapBadge: 'PROXY VS. APP MISMATCH',
        roadmapSummary: 'See what breaks when a front-door security gate and a backend app disagree on which URL you asked for.',
        storyChapter: 'Act 1 · Chapter 5: Fooling the Front-Door Guard',
        storyTitle: 'Proxy vs. Backend Routing Discrepancy',
        objective: 'Bypass the front proxy\'s /admin block by sending GET /?username=carlos with "X-Original-URL: /admin/delete" (or GET / with "X-Original-URL: /admin/delete?username=carlos") so the backend executes the deletion.',
        sandboxGoal: 'Delete user carlos past the front proxy',
        storyBridge: 'Panicked after Lab 04, ops slapped a reverse-proxy firewall in front of the app to block every request starting with /admin. Too bad the backend framework still obeys a special rewrite header!',
        defenderReaction: 'Dev Log: "Our front-end proxy denies all /admin requests with 403 Forbidden. Nobody can reach /admin from the internet now!"',
        companionDialogue: {
            briefing: 'Direct GET /admin gets blocked with 403 by the proxy. Keep "/" as the main URL path so the proxy lets it through, while smuggling the real admin path inside X-Original-URL!',
            solved: 'Split-brain bypass! The proxy saw "/" and waved you through, while the backend read X-Original-URL and deleted Carlos. Answer the 2 quiz questions!',
            blocked: '403 Forbidden! The front-end reverse proxy blocks ANY request whose main URL starts with /admin—even if headers are attached. Send GET / (or /?username=carlos) with X-Original-URL instead!'
        },
        vulnerabilitySummary: 'A front-end reverse proxy blocks requests whose request-line URI starts with /admin. However, the backend framework prioritizes the client-controlled X-Original-URL header for routing, allowing GET /?username=carlos + X-Original-URL: /admin/delete (or / + X-Original-URL: /admin/delete?username=carlos) to slip past the proxy.',
        labAnalogy: 'A building lobby guard who only reads the envelope address ("Mailroom /"), never noticing the inner slip saying "Deliver straight to the CEO Vault (/admin)".',
        bullets: [
            'The front-end reverse proxy checks only the HTTP request-line path and blocks <code>/admin</code> with <code>403 Forbidden</code>.',
            'The backend app framework checks <code>req.headers["x-original-url"]</code> first and routes to whatever path is written there.',
            'Sending <code>GET /?username=carlos</code> with <code>X-Original-URL: /admin/delete</code> passes the proxy check and executes the deletion on the backend.'
        ],
        hint: 'Request GET /?username=carlos (allowed by the proxy) and attach X-Original-URL: /admin/delete (or use GET / with X-Original-URL: /admin/delete?username=carlos).',
        probes: [
            { label: 'GET /admin (Blocked 403)', value: '/admin' },
            { label: '⚡ GET / ; X-Original-URL: /admin', value: '/ ; X-Original-URL: /admin', isExploit: true },
            { label: '⚡ GET /?username=carlos ; X-Original-URL: /admin/delete', value: '/?username=carlos ; X-Original-URL: /admin/delete', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '// Front-end Proxy Rule:', active: true },
            { num: 2, code: 'if (req.url.startsWith("/admin")) return 403; // Only checks request line!', active: true },
            { num: 3, code: '', active: false },
            { num: 4, code: '// Back-end App Router:', active: true },
            { num: 5, code: '// FLAW: Trusts client-supplied X-Original-URL over the proxy-checked path!', active: false, comment: true },
            { num: 6, code: 'const targetPath = req.headers["x-original-url"] || req.path;', active: true },
            { num: 7, code: 'router.dispatch(targetPath, req.query);', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            // 1. Proxy Precedence First: inspect the request-line URI before any semicolon headers
            const reqUriRaw = input.split(';')[0].trim().replace(/^GET\s+/i, '');
            const reqUri = reqUriRaw === '' ? '/' : (reqUriRaw.startsWith('/') ? reqUriRaw : `/${reqUriRaw}`);

            if (/^\/admin(?:\b|\/|\?|$)/i.test(reqUri)) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request-Line URI', value: reqUri, highlight: true },
                        { label: '2. Front-End Proxy Filter', value: 'Matched req.url.startsWith("/admin") -> DENY', status: 'blocked' },
                        { label: '3. Verdict', value: '403 Forbidden (Blocked before reaching backend)' }
                    ],
                    filterSummary: 'PROXY BLOCKED (403)',
                    joinedPath: input,
                    output: 'HTTP/1.1 403 Forbidden\nServer: front-end-proxy\nContent-Type: text/plain\n\nAccess Denied: Requests to /admin are blocked by the front-end proxy.',
                    activeLines: [1, 2],
                    blocked: true,
                    statusCode: '403 Forbidden',
                    blockReason: 'Front-end proxy blocked request because request-line URI starts with /admin.',
                    companionMood: 'blocked'
                });
            }

            // 2. Request passed front-end proxy; inspect X-Original-URL header on backend
            const headerMatch = input.match(/X-Original-URL\s*:\s*([^\r\n;]+)/i);
            const headerRaw = headerMatch ? headerMatch[1].trim() : '';

            if (headerRaw) {
                const [headerPathOnly, headerQuery = ''] = headerRaw.split('?');
                const reqQuery = reqUri.includes('?') ? reqUri.slice(reqUri.indexOf('?') + 1) : '';
                const combinedQuery = [reqQuery, headerQuery].filter(Boolean).join('&');
                const params = new URLSearchParams(combinedQuery);
                const targetUser = (params.get('username') || '').toLowerCase();

                if (/^\/admin\/delete\/?$/i.test(headerPathOnly) && targetUser === 'carlos') {
                    return buildAuthResult({
                        steps: [
                            { label: '1. Front-End URI Check', value: `URI "${reqUri}" -> ALLOWED by proxy`, highlight: true },
                            { label: '2. Header Inspection', value: `X-Original-URL: ${headerRaw}`, highlight: true },
                            { label: '3. Back-End Rewrite', value: 'Framework router dispatches /admin/delete with username=carlos', status: 'bypassed' },
                            { label: '4. Administrative Action', value: 'Carlos deleted successfully', isTarget: true }
                        ],
                        filterSummary: 'HEADER REWRITE BYPASS',
                        joinedPath: input,
                        isTarget: true,
                        output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Admin Action Executed</h1>\n<p class="text-emerald-400">Target user carlos deleted successfully via X-Original-URL! Lab Solved!</p>',
                        activeLines: [4, 6, 7],
                        companionMood: 'solved'
                    });
                }

                if (/^\/admin\/delete\/?$/i.test(headerPathOnly)) {
                    return buildAuthResult({
                        steps: [
                            { label: '1. Front-End URI Check', value: `URI "${reqUri}" -> ALLOWED by proxy` },
                            { label: '2. Header Inspection', value: `X-Original-URL: ${headerRaw}`, highlight: true },
                            { label: '3. Missing Parameter', value: 'Expected username=carlos in query string', status: 'neutral' }
                        ],
                        filterSummary: 'MISSING TARGET USER',
                        joinedPath: input,
                        statusCode: '400 Bad Request',
                        verdictLabel: 'WRONG TARGET',
                        output: 'HTTP/1.1 400 Bad Request\nContent-Type: text/plain\n\nMissing or wrong target parameter. Include username=carlos.',
                        activeLines: [4, 6, 7],
                        companionMood: 'blocked',
                        companionMessage: 'Your X-Original-URL hit /admin/delete, but you still need username=carlos! Try: /?username=carlos ; X-Original-URL: /admin/delete'
                    });
                }

                if (/^\/admin\/?$/i.test(headerPathOnly)) {
                    return buildAuthResult({
                        steps: [
                            { label: '1. Front-End URI Check', value: `URI "${reqUri}" -> ALLOWED by proxy`, highlight: true },
                            { label: '2. Header Inspection', value: `X-Original-URL: ${headerRaw}`, highlight: true },
                            { label: '3. Back-End Rewrite', value: 'Framework router dispatches /admin', status: 'bypassed' },
                            { label: '4. Panel State', value: 'Admin Panel Unlocked' }
                        ],
                        filterSummary: 'ADMIN ACCESSED VIA HEADER',
                        joinedPath: input,
                        output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Admin Panel</h1>\n<a href="/admin/delete?username=carlos">Delete Carlos</a>',
                        activeLines: [4, 6, 7],
                        companionMood: 'briefing',
                        companionMessage: 'Proxy bypassed! You loaded /admin via X-Original-URL. Now target /admin/delete with username=carlos!'
                    });
                }

                return buildAuthResult({
                    steps: [
                        { label: '1. Front-End URI Check', value: `URI "${reqUri}" -> ALLOWED by proxy` },
                        { label: '2. Back-End Rewrite', value: `X-Original-URL: ${headerRaw}` },
                        { label: '3. Status', value: '404 Not Found' }
                    ],
                    filterSummary: 'NOT FOUND',
                    joinedPath: input,
                    statusCode: '404 Not Found',
                    verdictLabel: '404 NOT FOUND',
                    output: `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nRoute not found: ${headerRaw}`,
                    activeLines: [6, 7],
                    companionMood: 'blocked',
                    companionMessage: 'That X-Original-URL path returned 404 Not Found. Point X-Original-URL to /admin/delete (with username=carlos)!'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Request URI', value: reqUri },
                    { label: '2. Proxy Gate', value: 'Pass-through allowed (does not start with /admin)' },
                    { label: '3. Standard Route', value: 'Public Storefront' }
                ],
                filterSummary: 'NORMAL REQUEST',
                joinedPath: reqUri,
                output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Welcome to CyberShop</h1>',
                activeLines: [1, 6],
                companionMood: 'briefing'
            });
        },
        quizPool: [
            {
                question: 'Why did sending GET /?username=carlos with X-Original-URL: /admin/delete bypass the front-end proxy block?',
                options: [
                    'Because the proxy checked only the request-line URI ("/") while the backend routed using the client-supplied X-Original-URL header',
                    'Because X-Original-URL encrypts the HTTP request so the proxy cannot see it',
                    'Because proxies automatically allow any request that contains a query parameter'
                ],
                correctIndex: 0,
                explanation: 'Correct! The front-end proxy and backend router disagreed on which URL represented the real destination.'
            },
            {
                question: 'Why did sending GET /admin with X-Original-URL: /admin/delete?username=carlos still fail with 403 Forbidden?',
                options: [
                    'Because the front-end proxy inspects the request-line URI (/admin) first and blocks it before the request reaches the backend',
                    'Because X-Original-URL cannot carry query parameters',
                    'Because /admin requires POST instead of GET'
                ],
                correctIndex: 0,
                explanation: 'Correct! Any request-line path starting with /admin is immediately rejected by the front-end proxy.'
            },
            {
                question: 'In the lobby guard analogy, what does the outer envelope address represent vs. the inner slip?',
                options: [
                    'The envelope address is the request-line URI ("/") checked by the proxy; the inner slip is the X-Original-URL header read by the backend',
                    'The envelope is the database and the inner slip is the HTML page',
                    'Both represent the user\'s password'
                ],
                correctIndex: 0,
                explanation: 'Correct! The lobby guard only checked the harmless outer address ("/") and passed along the hidden internal routing slip.'
            },
            {
                question: 'How should developers fix X-Original-URL routing discrepancies?',
                options: [
                    'Strip or ignore untrusted client X-Original-URL headers at the proxy and enforce session role authorization inside the backend app itself',
                    'Rename X-Original-URL to X-Secret-Path',
                    'Block all GET requests to "/" at the proxy'
                ],
                correctIndex: 0,
                explanation: 'Correct! Untrusted override headers must be stripped/disabled, and the backend must enforce role checks itself.'
            },
            {
                question: 'Why is enforcing access control solely at a front-end reverse proxy risky?',
                options: [
                    'Because proxy rules only inspect surface URL strings and can be bypassed if the backend resolves routes differently',
                    'Because reverse proxies cannot return 403 Forbidden',
                    'Because proxies delete all session cookies'
                ],
                correctIndex: 0,
                explanation: 'Correct! Security checks should live inside the application handler alongside the business logic, not solely in an external URL rule.'
            }
        ]
    },

    {
        id: 'lab-6',
        number: '06',
        level: 'PRACTITIONER',
        title: 'Method-based access control can be circumvented',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-method-based-access-control-can-be-circumvented',
        httpMethod: 'HTTP',
        endpointPrefix: '',
        filterBadge: 'METHOD BYPASS',
        telemetryMode: 'header-method-gate',
        backendFile: 'role_manager.java',
        roadmapBadge: 'HTTP VERB CHECK',
        roadmapSummary: 'Test what happens when an access rule locks down one HTTP request method but forgets about other verbs.',
        storyChapter: 'Act 1 · Chapter 6: Changing the Knock on the Door',
        storyTitle: 'Method-Specific Filter Bypass (POST → GET)',
        objective: 'Bypass the POST-only security rule on /admin-roles by switching the HTTP method from POST to GET (GET /admin-roles?username=wiener&action=upgrade) to promote wiener to Admin.',
        sandboxGoal: 'Promote wiener to administrator',
        storyBridge: 'To close Act 1, the devs ripped out the proxy rule and wrote a Java security filter directly on POST /admin-roles. Problem is, they only locked the "POST" verb—while their servlet quietly handles BOTH POST and GET in the same method!',
        defenderReaction: 'Dev Log: "We locked down HttpMethod.POST on /admin-roles to ROLE_ADMIN! Normal form submissions use POST, so regular users are blocked with 401!"',
        companionDialogue: {
            briefing: 'POST /admin-roles gets blocked with 401 Unauthorized. Notice you can test POSTX to confirm an unlisted verb skips the filter—and then switch cleanly to GET /admin-roles?username=wiener&action=upgrade to promote Wiener!',
            solved: 'Act 1 Complete! The security filter only guarded POST, so switching to GET slipped right past and promoted Wiener via doGet(). Clear the 2 quiz questions to start Act 2!',
            blocked: '401 Unauthorized! The security filter blocks POST requests unless you have ROLE_ADMIN. Try changing the method to GET (e.g. GET /admin-roles?username=wiener&action=upgrade)!'
        },
        vulnerabilitySummary: 'The security filter enforces ADMIN privileges only on HttpMethod.POST for /admin-roles, while unmatched methods fall through to permitAll(). Meanwhile, the backend servlet implements both doPost() and doGet() (forwarding both to handleRoleChange), letting GET /admin-roles?username=wiener&action=upgrade bypass authorization.',
        labAnalogy: 'A guard instructed: "Only check IDs if someone knocks with the front knocker (POST)." Someone uses the side bell (GET) and the butler opens the same door anyway.',
        bullets: [
            'The role-upgrade endpoint <code>/admin-roles</code> is guarded by a rule matching only <code>HttpMethod.POST</code>.',
            'Unmatched HTTP methods fall through to <code>.anyRequest().permitAll()</code>, while the servlet routes both <code>doPost()</code> and <code>doGet()</code> to the same handler.',
            'Testing an unusual method like <code>POSTX</code> bypasses the filter (missing parameter error), proving the gap, and switching to <code>GET /admin-roles?username=wiener&amp;action=upgrade</code> elevates Wiener to Admin.'
        ],
        hint: 'Change POST /admin-roles to GET /admin-roles?username=wiener&action=upgrade.',
        probes: [
            { label: 'POST /admin-roles?username=wiener&action=upgrade (401)', value: 'POST /admin-roles?username=wiener&action=upgrade' },
            { label: 'POSTX /admin-roles (Probe)', value: 'POSTX /admin-roles' },
            { label: '⚡ GET /admin-roles?username=wiener&action=upgrade', value: 'GET /admin-roles?username=wiener&action=upgrade', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '// Security Filter Configuration:', active: true },
            { num: 2, code: 'http.authorizeRequests()', active: true },
            { num: 3, code: '    .antMatchers(HttpMethod.POST, "/admin-roles").hasRole("ADMIN")', active: true },
            { num: 4, code: '    // FLAW: Only guards POST! GET and other verbs fall through to permitAll()', active: false, comment: true },
            { num: 5, code: '    .anyRequest().permitAll();', active: true },
            { num: 6, code: '', active: false },
            { num: 7, code: '// Servlet handles BOTH doPost and doGet identically!', active: false, comment: true },
            { num: 8, code: 'protected void doGet(HttpServletRequest req, HttpServletResponse res) { handleRoleChange(req); }', active: true },
            { num: 9, code: 'protected void doPost(HttpServletRequest req, HttpServletResponse res) { handleRoleChange(req); }', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const methodMatch = input.match(/^([A-Za-z]+)\s+(.+)$/);
            const method = methodMatch ? methodMatch[1].toUpperCase() : 'POST';
            const uri = methodMatch ? methodMatch[2].trim() : input;

            if (method === 'POST') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request Method', value: 'POST', highlight: true },
                        { label: '2. AntMatcher Filter', value: 'antMatchers(HttpMethod.POST, "/admin-roles")', status: 'blocked' },
                        { label: '3. Role Verification', value: 'Failed: User session lacks ROLE_ADMIN' },
                        { label: '4. Decision', value: '401 Unauthorized' }
                    ],
                    filterSummary: 'POST BLOCKED BY SECURITY FILTER',
                    joinedPath: input || 'POST /admin-roles',
                    output: 'HTTP/1.1 401 Unauthorized\nContent-Type: text/plain\n\nUnauthorized: Only users with ROLE_ADMIN can perform POST /admin-roles.',
                    activeLines: [1, 2, 3],
                    blocked: true,
                    statusCode: '401 Unauthorized',
                    blockReason: 'Security rule requires ROLE_ADMIN for POST /admin-roles.',
                    companionMood: 'blocked'
                });
            }

            if (method === 'POSTX') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request Method', value: 'POSTX (Diagnostic Verb)', highlight: true },
                        { label: '2. AntMatcher Filter', value: 'Skipped! Rule only matched HttpMethod.POST', status: 'bypassed' },
                        { label: '3. Fallback Rule', value: '.anyRequest().permitAll() forwarded to servlet', highlight: true },
                        { label: '4. Servlet Response', value: '400 Bad Request: Missing parameter "username"' }
                    ],
                    filterSummary: 'FILTER SKIPPED (PROBE)',
                    joinedPath: input,
                    statusCode: '400 Bad Request',
                    verdictLabel: 'FILTER SKIPPED (PROBE)',
                    output: 'HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "error": "Missing parameter \'username\'"\n}',
                    activeLines: [1, 2, 5],
                    companionMood: 'briefing',
                    companionMessage: 'Diagnostic hit! POSTX bypassed the POST-only auth filter and reached the servlet error ("Missing parameter"). Now switch the verb cleanly to GET /admin-roles?username=wiener&action=upgrade!'
                });
            }

            const hasAdminRolesPath = /^\/?admin-roles(?:\?|$)/i.test(uri);
            if (!hasAdminRolesPath) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request', value: input },
                        { label: '2. Router Lookup', value: 'Unknown path' },
                        { label: '3. Status', value: '404 Not Found' }
                    ],
                    filterSummary: 'NOT FOUND',
                    joinedPath: input,
                    statusCode: '404 Not Found',
                    verdictLabel: '404 NOT FOUND',
                    output: `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nCannot ${method} ${uri}`,
                    activeLines: [1],
                    companionMood: 'blocked',
                    companionMessage: '404 Not Found! Target /admin-roles using GET /admin-roles?username=wiener&action=upgrade.'
                });
            }

            const q = uri.includes('?') ? uri.slice(uri.indexOf('?') + 1) : '';
            const params = new URLSearchParams(q);
            const username = (params.get('username') || '').toLowerCase();
            const action = (params.get('action') || '').toLowerCase();

            if (method === 'GET' && username === 'wiener' && action === 'upgrade') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request Method', value: 'GET', highlight: true },
                        { label: '2. AntMatcher Filter', value: 'Bypassed! Rule only guards HttpMethod.POST', status: 'bypassed' },
                        { label: '3. Fallback Route', value: '.anyRequest().permitAll() passed request to doGet()', highlight: true },
                        { label: '4. Action Execution', value: 'Wiener promoted to Administrator! Lab Solved.', isTarget: true }
                    ],
                    filterSummary: 'METHOD BYPASS (GET UPGRADE)',
                    joinedPath: input,
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Role Updated</h1>\n<p class="text-emerald-400">User wiener has been promoted to ADMINISTRATOR via doGet()! Lab Solved!</p>',
                    activeLines: [1, 2, 5, 8],
                    companionMood: 'solved'
                });
            }

            if (method !== 'GET') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request Method', value: method, highlight: true },
                        { label: '2. AntMatcher Filter', value: 'Skipped! Rule only guards POST', status: 'bypassed' },
                        { label: '3. Guidance', value: 'Switch verb to GET /admin-roles?username=wiener&action=upgrade' }
                    ],
                    filterSummary: 'FILTER SKIPPED (PROBE)',
                    joinedPath: input,
                    statusCode: '400 Bad Request',
                    verdictLabel: 'FILTER SKIPPED (PROBE)',
                    output: `HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "error": "Method ${method} bypassed auth filter, but servlet expects GET with username=wiener&action=upgrade"\n}`,
                    activeLines: [1, 2, 5],
                    companionMood: 'briefing',
                    companionMessage: `Method ${method} skipped the POST-only filter! Now switch to GET /admin-roles?username=wiener&action=upgrade to promote Wiener.`
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Request Method', value: 'GET /admin-roles', highlight: true },
                    { label: '2. AntMatcher Filter', value: 'Bypassed (permitAll)', status: 'bypassed' },
                    { label: '3. Servlet Validation', value: 'Missing username=wiener&action=upgrade', status: 'neutral' }
                ],
                filterSummary: 'MISSING PARAMS',
                joinedPath: input,
                statusCode: '400 Bad Request',
                verdictLabel: 'MISSING PARAMS',
                output: 'HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "error": "Missing parameter \'username\' or \'action=upgrade\'"\n}',
                activeLines: [1, 2, 5, 8],
                companionMood: 'blocked',
                companionMessage: 'GET bypassed the filter! Add ?username=wiener&action=upgrade to promote Wiener.'
            });
        },
        quizPool: [
            {
                question: 'Why did changing POST to GET on /admin-roles bypass the security check?',
                options: [
                    'The filter matched HttpMethod.POST only, letting GET fall through to permitAll() while doGet() ran the same role logic',
                    'GET requests automatically grant ROLE_ADMIN in Java',
                    'Query parameters cannot be checked by security filters'
                ],
                correctIndex: 0,
                explanation: 'Correct! Binding an authorization rule solely to HttpMethod.POST left GET unprotected and handled identically by doGet().'
            },
            {
                question: 'How should URL authorization rules be written so HTTP verb switching cannot bypass them?',
                options: [
                    'Omit the specific HTTP method so the rule protects /admin-roles across ALL methods, and deny unmatched requests by default',
                    'Only protect POST and allow everything else with permitAll()',
                    'Require the URL to end with ?method=post'
                ],
                correctIndex: 0,
                explanation: 'Correct! Protecting the route across all HTTP methods and denying by default prevents verb-switching bypasses.'
            },
            {
                question: 'What did probing with an unrecognized method like POSTX reveal in this lab?',
                options: [
                    'That requests other than POST skip the authorization filter and reach the backend handler',
                    'That the server only runs Python',
                    'That POSTX upgrades users automatically'
                ],
                correctIndex: 0,
                explanation: 'Correct! Getting a servlet-level "Missing parameter" error instead of 401 proved non-POST methods bypassed the auth filter.'
            },
            {
                question: 'Why is .anyRequest().permitAll() dangerous as a fallback rule?',
                options: [
                    'Any route or HTTP method forgotten by earlier rules becomes open without an admin check',
                    'It blocks legitimate administrators from logging in',
                    'It deletes database tables on startup'
                ],
                correctIndex: 0,
                explanation: 'Correct! A fail-open permitAll() fallback lets any unlisted method or path bypass security.'
            },
            {
                question: 'Why is handling state-changing actions inside doGet() (alongside doPost()) dangerous?',
                options: [
                    'It allows state changes over GET, exposing the endpoint to method-based access bypasses',
                    'It prevents browsers from rendering HTML',
                    'It slows down Java compilation'
                ],
                correctIndex: 0,
                explanation: 'Correct! State-changing admin actions must never execute inside doGet().'
            }
        ]
    },

    // =========================================================================
    // ACT 2 · Chapters 7–11: Breaching Peer Data & IDORs
    // =========================================================================
    {
        id: 'lab-7',
        number: '07',
        level: 'APPRENTICE',
        title: 'User ID controlled by request parameter',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-user-id-controlled-by-request-parameter',
        httpMethod: 'GET',
        endpointPrefix: '/my-account?id=',
        filterBadge: 'HORIZONTAL IDOR',
        telemetryMode: 'horizontal-ownership',
        backendFile: 'account_view.py',
        roadmapBadge: 'PEER ACCOUNT IDOR',
        roadmapSummary: 'Cross sideways into another regular user\'s private profile when the server forgets to check ownership.',
        storyChapter: 'Act 2 · Chapter 7: Room 204 Opens Room 205',
        storyTitle: 'Horizontal IDOR via Predictable Username',
        objective: 'Change the "id" query parameter from wiener to carlos (/my-account?id=carlos) to steal Carlos\'s private API key.',
        sandboxGoal: 'Read Carlos\'s API key',
        storyBridge: 'Welcome to Act 2! After locking down the Admin Panel, the devs relaxed—forgetting that regular users shouldn\'t see EACH OTHER\'S private pages either. On /my-account, the URL asks ?id=wiener to load your API key.',
        defenderReaction: 'Dev Log: "Regular users can\'t reach /admin anymore! And /my-account just shows their own profile when they click My Account."',
        companionDialogue: {
            briefing: 'You\'re logged in as wiener, and your link says ?id=wiener. What happens if you type "carlos" into that id box instead?',
            solved: 'Horizontal IDOR! Same privilege level, different person\'s private API key. Answer the 2 quiz questions!',
            blocked: 'User not found—or you\'re only viewing your own profile (wiener). Try changing id=wiener to id=carlos!'
        },
        vulnerabilitySummary: 'The /my-account endpoint fetches whichever username appears in ?id= without verifying that it matches the logged-in user\'s session. Changing ?id=wiener to ?id=carlos leaks Carlos\'s private API key.',
        labAnalogy: 'Asking a hotel clerk for "the mail for Room 205" while holding Room 204\'s keycard—and the clerk hands it over without checking your name.',
        bullets: [
            'The profile page loads account details and an API key (a private password-like code used by apps) using <code>/my-account?id=wiener</code>.',
            'The backend reads <code>request.args.get("id")</code> directly instead of checking who owns the logged-in session.',
            'Swapping <code>id=wiener</code> to <code>id=carlos</code> triggers a Horizontal IDOR, exposing Carlos\'s API key.'
        ],
        hint: 'Change the id parameter from wiener to carlos to inspect Carlos\'s account page and API key.',
        probes: [
            { label: 'id=wiener (Own Profile)', value: 'wiener' },
            { label: '⚡ id=carlos (Peer Target)', value: 'carlos', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '@app.route("/my-account")', active: true },
            { num: 2, code: 'def user_account():', active: true },
            { num: 3, code: '    # FLAW: Reads ?id= from URL instead of session["username"] (no ownership check!)', active: false, comment: true },
            { num: 4, code: '    target_user = request.args.get("id")', active: true },
            { num: 5, code: '    profile = db.get_user(target_user)', active: true },
            { num: 6, code: '    return render_template("account.html", profile=profile)', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const isCarlos = /^(?:.*id=)?carlos(?:&|$)/i.test(input);
            const isWiener = /^(?:.*id=)?wiener(?:&|$)/i.test(input);

            if (isCarlos) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Param', value: 'id=carlos', highlight: true },
                        { label: '2. Ownership Check', value: 'NONE: session["username"] (wiener) !== id (carlos) ignored!', status: 'bypassed' },
                        { label: '3. DB Lookup', value: 'db.get_user("carlos") fetched', highlight: true },
                        { label: '4. Exfiltrated API Key', value: 'f4b9319e-a892-4112-9c32-8419dbf29104', isTarget: true }
                    ],
                    filterSummary: 'IDOR: CARLOS API KEY EXFILTRATED',
                    joinedPath: '/my-account?id=' + input,
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<div class="account-card">\n  <h2>User Profile: carlos</h2>\n  <p>Email: carlos@normal-user.net</p>\n  <p><strong>Your API Key:</strong> <code class="text-emerald-400 font-bold">f4b9319e-a892-4112-9c32-8419dbf29104</code></p>\n</div>',
                    activeLines: [1, 2, 4, 5, 6],
                    companionMood: 'solved'
                });
            }

            if (isWiener) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Param', value: 'id=wiener' },
                        { label: '2. Ownership Check', value: 'Skipped (happened to request own username)' },
                        { label: '3. DB Lookup', value: 'db.get_user("wiener")' },
                        { label: '4. View Rendered', value: 'Wiener Profile' }
                    ],
                    filterSummary: 'OWN PROFILE',
                    joinedPath: '/my-account?id=' + input,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<div class="account-card">\n  <h2>User Profile: wiener</h2>\n  <p>Email: wiener@normal-user.net</p>\n  <p>Your API Key: <code>a1b2c3d4-wiener-key-5678</code></p>\n</div>',
                    activeLines: [1, 2, 4, 5, 6],
                    companionMood: 'briefing'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Injected Param', value: input || '(empty)' },
                    { label: '2. DB Lookup', value: 'User does not exist' },
                    { label: '3. Status', value: '404 Not Found' }
                ],
                filterSummary: 'USER NOT FOUND',
                joinedPath: '/my-account?id=' + input,
                statusCode: '404 Not Found',
                verdictLabel: '404 NOT FOUND',
                output: `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nUser not found: ${input || '(empty)'}`,
                activeLines: [1, 2, 4, 5],
                companionMood: 'blocked'
            });
        },
        quizPool: [
            {
                question: 'What is Horizontal Privilege Escalation (IDOR)?',
                options: [
                    'A regular user accessing private resources belonging to another user at the same privilege level',
                    'An ordinary user becoming a system administrator',
                    'A browser caching CSS files'
                ],
                correctIndex: 0,
                explanation: 'Correct! Horizontal Privilege Escalation (IDOR) lets a user access a peer\'s private data at the same privilege tier.'
            },
            {
                question: 'Why was /my-account?id=carlos vulnerable?',
                options: [
                    'The server used the URL id parameter without checking if it matched the logged-in session user',
                    'The API key was too short',
                    'GET requests cannot carry usernames'
                ],
                correctIndex: 0,
                explanation: 'Correct! Trusting ?id= from the URL without comparing it to session["username"] allowed anyone to read Carlos\'s account.'
            },
            {
                question: 'What is the cleanest way to prevent IDOR on a personal /my-account page?',
                options: [
                    'Ignore any ?id= parameter and load the profile solely from session["username"]',
                    'Hide the ?id= parameter in a hidden input',
                    'Return the API key in bold text'
                ],
                correctIndex: 0,
                explanation: 'Correct! The server already knows who is logged in from the session, so no ?id= parameter is needed.'
            },
            {
                question: 'When an endpoint must accept an object ID (like an invoice), what check is required?',
                options: [
                    'Verify that object.owner === session.user before returning it',
                    'Verify that the ID is a positive number',
                    'Verify that the browser sent a User-Agent header'
                ],
                correctIndex: 0,
                explanation: 'Correct! Object-level authorization requires verifying ownership against the logged-in session.'
            },
            {
                question: 'Why do predictable identifiers like usernames or 1, 2, 3 make IDORs easy to exploit?',
                options: [
                    'Attackers can trivially guess or loop through other users\' identifiers',
                    'Predictable identifiers cause SQL syntax errors',
                    'Predictable identifiers automatically disable HTTPS'
                ],
                correctIndex: 0,
                explanation: 'Correct! Predictable IDs make it effortless to target or enumerate other accounts.'
            }
        ]
    },

    {
        id: 'lab-8',
        number: '08',
        level: 'APPRENTICE',
        title: 'User ID controlled by request parameter, with unpredictable user IDs',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-user-id-controlled-by-request-parameter-with-unpredictable-user-ids',
        httpMethod: 'GET',
        endpointPrefix: '/my-account?id=',
        filterBadge: 'GUID DISCOVERY',
        telemetryMode: 'horizontal-ownership',
        backendFile: 'blog_service.py',
        roadmapBadge: 'UNGUESSABLE IDS',
        roadmapSummary: 'See why replacing simple usernames with long random IDs still fails if those IDs leak elsewhere.',
        storyChapter: 'Act 2 · Chapter 8: The Long Random Locker Number',
        storyTitle: 'Random GUIDs Leaked in Public Blog Posts',
        objective: 'Find Carlos\'s hidden user GUID inside the public /blogs page, then load /my-account?id=8f29e194-a312-4211-9a73-98214bb31f90 to extract his API key.',
        sandboxGoal: 'Read Carlos\'s API key',
        storyBridge: 'Busted in Lab 07! The devs replaced "id=carlos" with long, unguessable 36-character GUIDs. Great—except the public blog page prints every author\'s GUID right inside their profile link!',
        defenderReaction: 'Dev Log: "Nobody can guess a 128-bit GUID like 8f29e194-...! Now /my-account?id= is impossible to exploit!"',
        companionDialogue: {
            briefing: 'You can\'t guess Carlos\'s GUID by hand—but check /blogs?author=carlos first! Apps often leak user IDs in public posts or author links.',
            solved: 'Randomness isn\'t access control! Even a 128-bit GUID fails if it\'s leaked publicly and never checked against your session. Answer the 2 quiz questions!',
            blocked: 'No account matches that ID! Check /blogs?author=carlos first to copy Carlos\'s real GUID.'
        },
        vulnerabilitySummary: 'Account lookups now use random GUIDs instead of usernames, but /my-account?id={guid} still lacks an ownership check. Meanwhile, public blog posts expose Carlos\'s author GUID in the HTML link.',
        labAnalogy: 'Switching locker numbers from "5" to "84920173"—then writing "Carlos\'s Locker: 84920173" on the lobby bulletin board.',
        bullets: [
            'User accounts now use random GUIDs like <code>8f29e194-a312-4211-9a73-98214bb31f90</code>.',
            'Public blog posts written by Carlos expose his author GUID inside the HTML author link.',
            'Because <code>/my-account</code> still skips ownership verification, passing Carlos\'s leaked GUID reveals his API key.'
        ],
        hint: 'Inspect /blogs?author=carlos to find Carlos\'s data-author-guid, then query /my-account?id={guid}.',
        probes: [
            { label: 'View /blogs?author=carlos', value: '/blogs?author=carlos' },
            { label: '⚡ id=8f29e194-a312-4211-9a73-98214bb31f90', value: '8f29e194-a312-4211-9a73-98214bb31f90', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '@app.route("/blogs")', active: true },
            { num: 2, code: 'def list_blogs():', active: true },
            { num: 3, code: '    # Leaks author GUID publicly in HTML link!', active: false, comment: true },
            { num: 4, code: '    return render_template("blogs.html", posts=db.get_posts())', active: true },
            { num: 5, code: '', active: false },
            { num: 6, code: '@app.route("/my-account")', active: true },
            { num: 7, code: 'def account():', active: true },
            { num: 8, code: '    # FLAW: Assumes GUID is secret; never checks if session user owns this GUID!', active: false, comment: true },
            { num: 9, code: '    return render_template("account.html", user=db.find_by_guid(request.args.get("id")))', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const isCarlosGuid = /^(?:.*id=)?8f29e194-a312-4211-9a73-98214bb31f90(?:&|$)/i.test(input);
            const isBlog = /^\/?blogs(?:\?|$)/i.test(input);

            if (isCarlosGuid) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Carlos GUID', value: '8f29e194-a312-4211-9a73-98214bb31f90', highlight: true },
                        { label: '2. Ownership Check', value: 'Skipped! Server assumed GUID unguessability is security', status: 'bypassed' },
                        { label: '3. DB Lookup', value: 'db.find_by_guid(carlos_guid) returned Carlos profile', highlight: true },
                        { label: '4. Exfiltrated API Key', value: '9a721c04-d892-4f11-8891-20941bc49012', isTarget: true }
                    ],
                    filterSummary: 'GUID IDOR SUCCESSFUL',
                    joinedPath: '/my-account?id=8f29e194-a312-4211-9a73-98214bb31f90',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<div class="profile">\n  <h2>User Profile: carlos</h2>\n  <p>Account GUID: 8f29e194-a312-4211-9a73-98214bb31f90</p>\n  <p>API Key: <code class="text-emerald-400 font-bold">9a721c04-d892-4f11-8891-20941bc49012</code></p>\n</div>',
                    activeLines: [6, 7, 9],
                    companionMood: 'solved'
                });
            }

            if (isBlog) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request', value: 'GET /blogs?author=carlos' },
                        { label: '2. Post Author', value: 'Post: "Top 10 Security Tips" by carlos' },
                        { label: '3. Leaked GUID', value: 'data-author-guid="8f29e194-a312-4211-9a73-98214bb31f90"', highlight: true }
                    ],
                    filterSummary: 'AUTHOR GUID LEAKED',
                    joinedPath: '/blogs?author=carlos',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<article>\n  <h3>Web Security Tips</h3>\n  <p>By <a href="/blogs?author=carlos" data-author-guid="8f29e194-a312-4211-9a73-98214bb31f90">carlos</a></p>\n</article>',
                    activeLines: [1, 2, 4],
                    companionMood: 'briefing',
                    companionMessage: 'Found Carlos\'s GUID in the blog HTML! Paste 8f29e194-a312-4211-9a73-98214bb31f90 into ?id= next.'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Injected Param', value: input || '(empty)' },
                    { label: '2. DB Query', value: 'No profile found for GUID' },
                    { label: '3. Status', value: '404 Not Found' }
                ],
                filterSummary: 'GUID NOT FOUND',
                joinedPath: '/my-account?id=' + input,
                statusCode: '404 Not Found',
                verdictLabel: '404 NOT FOUND',
                output: `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nNo user account matches GUID: ${input || '(empty)'}`,
                activeLines: [6, 7, 9],
                companionMood: 'blocked'
            });
        },
        quizPool: [
            {
                question: 'Why don\'t random GUIDs/UUIDs alone stop IDOR vulnerabilities?',
                options: [
                    'GUIDs are frequently leaked in public app features like blog author links, and still need server ownership checks',
                    'GUIDs are always sequential numbers',
                    'Browsers automatically replace GUIDs with usernames'
                ],
                correctIndex: 0,
                explanation: 'Correct! Unguessable IDs still fail whenever they are exposed elsewhere and not verified against the logged-in session.'
            },
            {
                question: 'What is the difference between identifying an object and authorizing access to it?',
                options: [
                    'A GUID only identifies which account you mean; authorization checks whether your session is allowed to view it',
                    'Identification uses CSS while authorization uses HTML',
                    'They mean the exact same thing'
                ],
                correctIndex: 0,
                explanation: 'Correct! Naming a record (identification) does not prove permission to access it (authorization).'
            },
            {
                question: 'Where did Carlos\'s GUID leak in this lab?',
                options: [
                    'Inside the public blog post author HTML link',
                    'Inside /robots.txt',
                    'Inside an HTTP 403 error message'
                ],
                correctIndex: 0,
                explanation: 'Correct! Public blog posts by Carlos included his author GUID in the HTML link.'
            },
            {
                question: 'What check must /my-account?id={guid} perform even when using random GUIDs?',
                options: [
                    'Verify that the logged-in user\'s session GUID matches the requested GUID',
                    'Verify that the GUID contains hyphens',
                    'Verify that the user came from /blogs'
                ],
                correctIndex: 0,
                explanation: 'Correct! Server-side ownership verification is required regardless of how random the identifier looks.'
            },
            {
                question: 'True or False: Relying on GUID secrecy without permission checks is Security Through Obscurity.',
                options: [
                    'True — hiding an ID behind randomness does not replace authorization',
                    'False — random GUIDs guarantee full authorization'
                ],
                correctIndex: 0,
                explanation: 'Correct! Obscurity is never a substitute for real authorization checks.'
            }
        ]
    },

    {
        id: 'lab-9',
        number: '09',
        level: 'APPRENTICE',
        title: 'User ID controlled by request parameter with data leakage in redirect',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-user-id-controlled-by-request-parameter-with-data-leakage-in-redirect',
        httpMethod: 'GET',
        endpointPrefix: '/my-account?id=',
        filterBadge: '302 LEAK',
        telemetryMode: 'redirect-body-leak',
        backendFile: 'redirect_handler.php',
        roadmapBadge: 'SILENT REDIRECT LEAK',
        roadmapSummary: 'Uncover sensitive account data accidentally sent along inside a server redirect response.',
        storyChapter: 'Act 2 · Chapter 9: Slammed Door, Loud Whisper',
        storyTitle: '302 Redirect Body Leakage (Missing exit())',
        objective: 'Request ?id=carlos and inspect the raw HTTP 302 redirect response body (carlos [INSPECT 302 BODY]) before the browser auto-redirects to /login.',
        sandboxGoal: 'Read Carlos\'s leaked account data',
        storyBridge: 'Finally! In Lab 09, the devs added an ownership check: if your session doesn\'t match ?id=, it redirects you with 302 Found to /login. Except they forgot exit() after header("Location: /login"), so PHP keeps running and dumps Carlos\'s API key right inside the 302 response body!',
        defenderReaction: 'Dev Log: "If someone requests another user\'s ID, we immediately send header(\'Location: /login\')! Users just land on the login page!"',
        companionDialogue: {
            briefing: 'A normal browser automatically jumps to /login on a 302 redirect so you never see what\'s inside it. Use the raw 302 inspector probe to catch the leaked body!',
            solved: 'Caught red-handed! Without exit(), PHP wrote Carlos\'s API key into the 302 body even while redirecting. Answer the 2 quiz questions!',
            blocked: 'Wait—either you queried wiener (no redirect) or your browser followed the 302 redirect to /login. Probe "carlos [INSPECT 302 BODY]" to view the raw 302 payload!'
        },
        vulnerabilitySummary: 'When $_SESSION["user"] !== $_GET["id"], PHP sets header("Location: /login") (HTTP 302) without calling exit(). Script execution continues and renders Carlos\'s API key into the 302 response body, which browsers skip past when following the redirect.',
        labAnalogy: 'A teller shouting "Wrong counter, go to Window 2!" while still sliding your neighbor\'s bank statement across the desk behind you.',
        bullets: [
            'Requesting <code>/my-account?id=carlos</code> triggers an HTTP <code>302 Found</code> redirect to <code>/login</code>.',
            'Because the PHP script omits <code>exit()</code> after <code>header("Location: /login")</code>, execution continues and renders Carlos\'s API key into the 302 response body.',
            'Browsers automatically follow redirects and hide the 302 body, but inspecting raw HTTP traffic reveals the leaked API key.'
        ],
        hint: 'Inspect the raw HTTP 302 response body for /my-account?id=carlos before following the Location: /login redirect.',
        probes: [
            { label: 'Browser View: carlos (Auto-Redirects)', value: 'carlos' },
            { label: '⚡ Raw HTTP 302 Body: carlos', value: 'carlos [INSPECT 302 BODY]', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: 'if ($_SESSION["user"] !== $_GET["id"]) {', active: true },
            { num: 3, code: '    header("Location: /login");', active: true },
            { num: 4, code: '    // FLAW: Forgot exit()! Script keeps running and prints Carlos\'s profile below!', active: false, comment: true },
            { num: 5, code: '}', active: true },
            { num: 6, code: '$profile = getProfile($_GET["id"]);', active: true },
            { num: 7, code: 'echo "<h2>API Key: " . $profile["api_key"] . "</h2>";', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const isCarlos = /\bcarlos\b/i.test(input);
            const isWiener = /^(?:.*id=)?wiener(?:&|$)/i.test(input);
            const isInspectBody = /\b(INSPECT|302|BURP|RAW)\b/i.test(input);

            if (isCarlos && isInspectBody) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request', value: 'GET /my-account?id=carlos', highlight: true },
                        { label: '2. Header Check', value: 'Session mismatch -> header("Location: /login")', highlight: true },
                        { label: '3. Execution Leak', value: 'PHP forgot exit()! Rendered Carlos profile into 302 body', status: 'bypassed' },
                        { label: '4. Raw 302 Body Exfiltration', value: 'Carlos API key revealed in 302 payload', isTarget: true }
                    ],
                    filterSummary: '302 BODY LEAK EXFILTRATED',
                    joinedPath: '/my-account?id=' + input,
                    isTarget: true,
                    statusCode: '302 Found',
                    verdictLabel: '302 BODY LEAKED',
                    output: 'HTTP/1.1 302 Found\nLocation: /login\nContent-Type: text/html; charset=UTF-8\nContent-Length: 412\n\n<!-- VULNERABILITY: Execution continued after Location header! -->\n<div class="profile">\n  <h1>User Account: carlos</h1>\n  <p>Role: User</p>\n  <p>API Key: <strong class="text-emerald-400">8d9241b2-c019-4912-9281-a39201bd4912</strong></p>\n</div>',
                    activeLines: [1, 2, 3, 6, 7],
                    companionMood: 'solved'
                });
            }

            if (isCarlos) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Browser Request', value: 'GET /my-account?id=carlos' },
                        { label: '2. Response Received', value: '302 Found (Location: /login)' },
                        { label: '3. Browser Behavior', value: 'Browser automatically jumped to /login (302 body hidden)' },
                        { label: '4. User Perspective', value: 'Inspect raw 302 body to read leaked API key' }
                    ],
                    filterSummary: 'BROWSER REDIRECTED TO LOGIN',
                    joinedPath: '/my-account?id=carlos',
                    statusCode: '302 Found',
                    verdictLabel: 'AUTO-REDIRECTED',
                    output: 'HTTP/1.1 302 Found\nLocation: /login\n\n[Browser auto-followed redirect to /login — use "carlos [INSPECT 302 BODY]" to view raw 302 body!]',
                    activeLines: [1, 2, 3],
                    companionMood: 'blocked',
                    companionMessage: 'Your browser automatically followed 302 Location: /login! Click "Raw HTTP 302 Body: carlos" (or append [INSPECT 302 BODY]) to read the hidden response body.'
                });
            }

            if (isWiener) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Request', value: 'GET /my-account?id=wiener' },
                        { label: '2. Ownership Check', value: 'Session matches wiener' },
                        { label: '3. Status', value: '200 OK (Own profile)' }
                    ],
                    filterSummary: 'OWN PROFILE',
                    joinedPath: '/my-account?id=wiener',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Your Profile: wiener</h1>\n<p>API Key: a1b2c3d4-wiener-key-5678</p>',
                    activeLines: [1, 2, 6, 7],
                    companionMood: 'briefing'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Request', value: '/my-account?id=' + (input || '(empty)') },
                    { label: '2. Ownership Check', value: 'Session mismatch -> 302 Found -> /login' },
                    { label: '3. Browser Behavior', value: 'Auto-redirected to /login' }
                ],
                filterSummary: 'REDIRECTED TO /LOGIN',
                joinedPath: '/my-account?id=' + input,
                statusCode: '302 Found',
                verdictLabel: 'AUTO-REDIRECTED',
                output: 'HTTP/1.1 302 Found\nLocation: /login\n\n[Browser auto-followed redirect to /login. Probe "carlos [INSPECT 302 BODY]" to inspect Carlos\'s raw 302 leak.]',
                activeLines: [1, 2, 3],
                companionMood: 'blocked',
                companionMessage: '302 Redirected to /login! Probe "carlos [INSPECT 302 BODY]" to catch Carlos\'s profile inside the raw 302 body.'
            });
        },
        quizPool: [
            {
                question: 'Why does header("Location: /login") in PHP fail to stop sensitive data from rendering if exit() is missing?',
                options: [
                    'header() only sets an HTTP response header; PHP continues executing the rest of the script',
                    'PHP requires HTTPS before redirects work',
                    'Location headers only apply to POST requests'
                ],
                correctIndex: 0,
                explanation: 'Correct! Setting a Location header does not halt script execution—without exit(), the remaining lines still print sensitive output.'
            },
            {
                question: 'Why do regular browser users never notice data leaked inside an HTTP 302 body?',
                options: [
                    'Browsers automatically follow the Location header to /login without displaying the 302 body',
                    'Browsers refuse to download 302 responses',
                    '302 bodies are encrypted by the browser'
                ],
                correctIndex: 0,
                explanation: 'Correct! Standard browsers immediately navigate to the Location URL and never render the intermediate 302 body.'
            },
            {
                question: 'How can a security tester inspect the body of an HTTP 302 redirect?',
                options: [
                    'Inspecting raw HTTP traffic with an intercepting proxy before the browser follows the redirect',
                    'Pressing F5 repeatedly in the browser',
                    'Changing the browser font size'
                ],
                correctIndex: 0,
                explanation: 'Correct! An intercepting proxy captures the raw 302 headers and response body before redirect navigation.'
            },
            {
                question: 'What is the exact PHP fix to prevent post-redirect execution leaks?',
                options: [
                    'Call exit() or die() immediately after header("Location: /login")',
                    'Move header("Location: /login") to the bottom of the file',
                    'Add an HTML comment above header()'
                ],
                correctIndex: 0,
                explanation: 'Correct! Calling exit() right after setting the Location header halts execution immediately.'
            },
            {
                question: 'What happens in the teller analogy when exit() is omitted?',
                options: [
                    'The server still hands out sensitive data even while telling the client to go elsewhere',
                    'The bank closes for the day',
                    'The teller checks your ID twice'
                ],
                correctIndex: 0,
                explanation: 'Correct! The redirect tells the browser to leave, yet the server still leaks the secret payload in the same response.'
            }
        ]
    },

    {
        id: 'lab-10',
        number: '10',
        level: 'APPRENTICE',
        title: 'User ID controlled by request parameter with password disclosure',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-user-id-controlled-by-request-parameter-with-password-disclosure',
        httpMethod: 'GET',
        endpointPrefix: '/my-account?id=',
        filterBadge: 'PASSWORD LEAK',
        telemetryMode: 'horizontal-ownership',
        backendFile: 'account_settings.php',
        roadmapBadge: 'MASKED INPUT LEAK',
        roadmapSummary: 'See why browser password dots hide text on screen while leaving secrets readable underneath.',
        storyChapter: 'Act 2 · Chapter 10: Hidden Behind Dots, Plain in HTML',
        storyTitle: 'Pre-Filled Password Disclosure via IDOR',
        objective: 'Load ?id=administrator (or test ?id=carlos first) to read the administrator\'s pre-filled password from the HTML <input type="password" value="..."> source.',
        sandboxGoal: 'Read the administrator\'s password',
        storyBridge: 'The devs fixed the 302 redirect, yet left an IDOR on the account settings form—and worse, that form pre-fills the user\'s current password inside an HTML <input type="password"> box!',
        defenderReaction: 'Dev Log: "Even if someone opens the form, type=\'password\' turns the password into harmless black dots on screen!"',
        companionDialogue: {
            briefing: 'Black dots only hide passwords from someone looking over your shoulder—the raw password is still sitting inside the HTML value="..." attribute! Try id=administrator.',
            solved: 'Password harvested straight from the HTML source! Now you could log in as administrator and delete Carlos. Answer the 2 quiz questions!',
            blocked: 'Hint: Testing wiener only shows your own password, and testing carlos leaks a peer password—switch to id=administrator to grab the admin password and solve the lab!'
        },
        vulnerabilitySummary: 'The account settings page loads any user via ?id= without checking the session and pre-fills <input type="password" value="..."> with their cleartext password. Visual dot masking does not hide the value attribute in HTML source.',
        labAnalogy: 'Covering a secret note with sunglasses so it looks dark—anyone who picks up the paper and reads it in daylight sees every word.',
        bullets: [
            'The settings form pre-populates the password box using <code>&lt;input type="password" value="..."&gt;</code>.',
            'Changing <code>?id=wiener</code> to <code>?id=administrator</code> loads the admin account record with no ownership check.',
            'Inspecting the HTML source reveals the administrator\'s raw password inside <code>value="..."</code>, enabling full admin login to delete Carlos.'
        ],
        hint: 'Request /my-account?id=administrator and inspect the value="..." attribute of the password input.',
        probes: [
            { label: 'id=wiener', value: 'wiener' },
            { label: 'id=carlos (Peer Leak)', value: 'carlos' },
            { label: '⚡ id=administrator', value: 'administrator', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '$user = getUser($_GET["id"]); // FLAW: Loads any user ID without session check', active: true },
            { num: 2, code: '?>', active: true },
            { num: 3, code: '<form action="/my-account/update" method="POST">', active: true },
            { num: 4, code: '  <input type="text" name="username" value="<?=$user["username"]?>">', active: true },
            { num: 5, code: '  <!-- FLAW: Sends raw password inside client HTML value attribute! -->', active: false, comment: true },
            { num: 6, code: '  <input type="password" name="password" value="<?=$user["password"]?>">', active: true },
            { num: 7, code: '</form>', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const isAdmin = /^(?:.*id=)?administrator(?:&|$)/i.test(input);
            const isCarlos = /^(?:.*id=)?carlos(?:&|$)/i.test(input);
            const isWiener = /^(?:.*id=)?wiener(?:&|$)/i.test(input);

            if (isAdmin) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Param', value: 'id=administrator', highlight: true },
                        { label: '2. Authorization Check', value: 'Missing session verification', status: 'bypassed' },
                        { label: '3. DB Fetch', value: 'Loaded administrator profile record', highlight: true },
                        { label: '4. Disclosed Admin Password', value: 'h4ck3r_p4ss_9912 (Extracted from HTML value attribute)', isTarget: true }
                    ],
                    filterSummary: 'ADMIN PASSWORD DISCLOSED',
                    joinedPath: '/my-account?id=administrator',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<form action="/my-account/update">\n  <label>Username</label>\n  <input type="text" name="username" value="administrator">\n  <label>Password</label>\n  <input type="password" name="password" value="h4ck3r_p4ss_9912">\n</form>\n\n<p class="text-emerald-400">Admin Password Disclosed! Log in as administrator to delete carlos and solve lab.</p>',
                    activeLines: [1, 3, 4, 6, 7],
                    companionMood: 'solved'
                });
            }

            if (isCarlos) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Param', value: 'id=carlos', highlight: true },
                        { label: '2. Authorization Check', value: 'Missing session verification', status: 'bypassed' },
                        { label: '3. Peer Password Leak', value: 'c4rl0s_p@ss_204 (Peer password exposed in HTML)', highlight: true },
                        { label: '4. Next Step', value: 'Target id=administrator for full admin access' }
                    ],
                    blocked: true,
                    filterSummary: 'PEER PASSWORD LEAKED (CARLOS)',
                    joinedPath: '/my-account?id=carlos',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<form action="/my-account/update">\n  <input type="text" name="username" value="carlos">\n  <input type="password" name="password" value="c4rl0s_p@ss_204">\n</form>',
                    activeLines: [1, 3, 4, 6, 7],
                    companionMood: 'blocked',
                    companionMessage: 'Good catch—you leaked Carlos\'s pre-filled password via IDOR! Now probe id=administrator to get the admin password needed to delete Carlos.'
                });
            }

            if (isWiener) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Param', value: 'id=wiener' },
                        { label: '2. Profile', value: 'Loaded Wiener\'s own settings form' }
                    ],
                    filterSummary: 'OWN PROFILE',
                    joinedPath: '/my-account?id=wiener',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<form action="/my-account/update">\n  <input type="text" name="username" value="wiener">\n  <input type="password" name="password" value="peter">\n</form>',
                    activeLines: [1, 3, 4, 6, 7],
                    companionMood: 'briefing'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Param', value: input || '(empty)' },
                    { label: '2. DB Lookup', value: 'User does not exist' },
                    { label: '3. Status', value: '404 Not Found' }
                ],
                filterSummary: 'USER NOT FOUND',
                joinedPath: '/my-account?id=' + input,
                statusCode: '404 Not Found',
                verdictLabel: '404 NOT FOUND',
                output: `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nUser not found: ${input || '(empty)'}`,
                activeLines: [1],
                companionMood: 'blocked'
            });
        },
        quizPool: [
            {
                question: 'Why does <input type="password" value="secret"> fail to protect the password from someone viewing the response?',
                options: [
                    'type="password" only masks characters visually on screen; the raw text remains in the HTML value attribute',
                    'HTML5 forbids type="password" on POST forms',
                    'Browsers convert password inputs into cookies automatically'
                ],
                correctIndex: 0,
                explanation: 'Correct! Visual bullet masking only hides characters on screen—anyone inspecting the HTML source reads the raw value.'
            },
            {
                question: 'How should a secure password-change form handle the current password field?',
                options: [
                    'Leave password inputs completely blank and never echo existing passwords back to the browser',
                    'Pre-fill the password in Base64 inside value="..."',
                    'Send the password in a query parameter'
                ],
                correctIndex: 0,
                explanation: 'Correct! Never send stored passwords back to the client; password inputs should always start blank.'
            },
            {
                question: 'Which two flaws combined to make this lab exploitable?',
                options: [
                    'Missing session ownership check on ?id= plus pre-filling cleartext passwords in HTML',
                    'Using PHP instead of Python plus missing /robots.txt',
                    'Using 302 redirects plus POSTX verbs'
                ],
                correctIndex: 0,
                explanation: 'Correct! The IDOR let you load administrator\'s page, and the pre-filled HTML value disclosed their raw password.'
            },
            {
                question: 'After reading the administrator\'s password from HTML, how is the PortSwigger lab completed?',
                options: [
                    'Log in as administrator and delete carlos from the admin panel',
                    'Delete /robots.txt',
                    'Change the browser theme to dark mode'
                ],
                correctIndex: 0,
                explanation: 'Correct! With the administrator\'s password, you log in legitimately as admin and delete Carlos.'
            },
            {
                question: 'Why should passwords never be stored or returned in plaintext by the backend?',
                options: [
                    'So neither bugs nor IDORs can ever disclose raw user passwords',
                    'Because plaintext passwords slow down HTML rendering',
                    'Because CSS cannot style plaintext strings'
                ],
                correctIndex: 0,
                explanation: 'Correct! Passwords should be hashed with strong salted algorithms and never returned to the browser.'
            }
        ]
    },

    {
        id: 'lab-11',
        number: '11',
        level: 'APPRENTICE',
        title: 'Insecure direct object references',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-insecure-direct-object-references',
        httpMethod: 'GET',
        endpointPrefix: '/download-transcript/',
        filterBadge: 'STATIC FILE IDOR',
        telemetryMode: 'horizontal-ownership',
        backendFile: 'chat_storage.js',
        roadmapBadge: 'SEQUENTIAL FILE IDOR',
        roadmapSummary: 'Spot how predictable sequential filenames let any visitor fetch another user\'s saved conversation.',
        storyChapter: 'Act 2 · Chapter 11: File #2 Belongs to You, File #1 Belongs to Carlos',
        storyTitle: 'Static Chat Transcript IDOR',
        objective: 'Change the downloaded chat transcript filename from 2.txt to 1.txt (/download-transcript/1.txt) to read Carlos\'s chat log and password.',
        sandboxGoal: 'Read Carlos\'s chat transcript',
        storyBridge: 'To close Act 2, the devs locked down /my-account—but left a brand-new Live Chat "View transcript" download button. Your chat saved as 2.txt. Guess what happened to chat #1 right before yours?',
        defenderReaction: 'Dev Log: "It\'s just static .txt logs in a folder! Nobody knows the other chat file names unless they click View transcript."',
        companionDialogue: {
            briefing: 'Your chat downloaded as /download-transcript/2.txt. Sequential numbers are a dead giveaway—try requesting 1.txt!',
            solved: 'Act 2 Complete! Static files still need ownership checks—1.txt handed over Carlos\'s password. Answer the 2 quiz questions for the final Act!',
            blocked: '404 File Not Found! Only 1.txt and 2.txt exist in the transcript folder—try 1.txt!'
        },
        vulnerabilitySummary: 'Support chat transcripts are saved as sequential files (/download-transcript/2.txt) and served directly by filename with no session ownership check. Decrementing 2.txt to 1.txt exposes Carlos\'s chat log containing his password.',
        labAnalogy: 'A clinic leaving patient folders in an unlocked hallway tray numbered "Patient 1", "Patient 2"—anyone handed Folder 2 can just reach for Folder 1.',
        bullets: [
            'Live chat transcripts are stored on disk as sequential files such as <code>/download-transcript/2.txt</code>.',
            'The download route reads <code>req.params.file</code> directly without verifying whether the logged-in user participated in that chat.',
            'Requesting <code>1.txt</code> retrieves Carlos\'s prior chat transcript and exposes his password in plaintext.'
        ],
        hint: 'Change 2.txt to 1.txt in /download-transcript/2.txt to read Carlos\'s transcript.',
        probes: [
            { label: '2.txt (Own Chat)', value: '2.txt' },
            { label: '⚡ 1.txt (Carlos Chat)', value: '1.txt', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: 'app.get("/download-transcript/:file", (req, res) => {', active: true },
            { num: 2, code: '  const filename = req.params.file;', active: true },
            { num: 3, code: '  // FLAW: Streams any transcript file without checking if session user owns it!', active: false, comment: true },
            { num: 4, code: '  const filePath = path.join("/var/log/transcripts", filename);', active: true },
            { num: 5, code: '  return res.download(filePath);', active: true },
            { num: 6, code: '});', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const isOneTxt = /^\/?(?:download-transcript\/)?1\.txt$/i.test(input);
            const isTwoTxt = /^\/?(?:download-transcript\/)?2\.txt$/i.test(input);

            if (isOneTxt) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Filename', value: '1.txt', highlight: true },
                        { label: '2. Direct Object Reference', value: '/var/log/transcripts/1.txt', highlight: true },
                        { label: '3. Ownership Verification', value: 'NONE: Any user can download any transcript', status: 'bypassed' },
                        { label: '4. Disclosed Secret', value: 'Carlos password: "s3cr3t_p@ss_carlos"', isTarget: true }
                    ],
                    filterSummary: 'IDOR CHAT TRANSCRIPT EXFILTRATED',
                    joinedPath: '/download-transcript/1.txt',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\n[Chat Transcript #1 - User: carlos]\nCarlos: Hi, I forgot my password.\nAgent: Hello Carlos. I have reset your temporary password to: s3cr3t_p@ss_carlos\nCarlos: Thank you!',
                    activeLines: [1, 2, 4, 5, 6],
                    companionMood: 'solved'
                });
            }

            if (isTwoTxt) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Filename', value: '2.txt' },
                        { label: '2. Path', value: '/var/log/transcripts/2.txt' },
                        { label: '3. Status', value: 'Current user chat transcript (wiener)' }
                    ],
                    filterSummary: 'OWN TRANSCRIPT',
                    joinedPath: '/download-transcript/2.txt',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\n[Chat Transcript #2 - User: wiener]\nWiener: Where is my order #4128?\nAgent: Checking for you now.',
                    activeLines: [1, 2, 4, 5, 6],
                    companionMood: 'briefing'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Filename', value: input || '(empty)' },
                    { label: '2. Status', value: '404 File Not Found' }
                ],
                filterSummary: 'FILE NOT FOUND',
                joinedPath: '/download-transcript/' + input,
                statusCode: '404 Not Found',
                verdictLabel: '404 NOT FOUND',
                output: `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nTranscript file not found: ${input || '(empty)'}`,
                activeLines: [1, 2],
                companionMood: 'blocked'
            });
        },
        quizPool: [
            {
                question: 'Why are sequential static downloads like /download-transcript/2.txt vulnerable to IDOR?',
                options: [
                    'The server streams the file by name without verifying that the requesting session owns that transcript',
                    'Text files cannot be served over HTTPS',
                    'Files ending in .txt ignore browser cookies'
                ],
                correctIndex: 0,
                explanation: 'Correct! Serving files directly from req.params.file without checking ownership lets anyone read another user\'s transcript.'
            },
            {
                question: 'How can developers prevent unauthorized users from downloading other customers\' transcripts?',
                options: [
                    'Map transcripts to owner user IDs in a database and check session.userId before streaming the file',
                    'Store transcripts in a public folder without links',
                    'Use uppercase .TXT extensions'
                ],
                correctIndex: 0,
                explanation: 'Correct! Transcript downloads must be authorized against the owner stored in the database.'
            },
            {
                question: 'Why did decrementing 2.txt to 1.txt immediately expose Carlos\'s data?',
                options: [
                    'Sequential numbering makes earlier users\' files trivial to enumerate',
                    'File #1 is always stored in the browser cache',
                    'Web servers automatically link 2.txt to 1.txt'
                ],
                correctIndex: 0,
                explanation: 'Correct! Sequential filenames allow trivial enumeration of prior chat sessions.'
            },
            {
                question: 'Which of these would NOT fix this static file IDOR?',
                options: [
                    'Renaming 1.txt to 1.pdf without adding an ownership check',
                    'Checking session.userId === transcript.ownerId before calling res.download()',
                    'Storing transcripts outside web root and gating downloads via session authorization'
                ],
                correctIndex: 0,
                explanation: 'Correct! Changing the file extension does nothing if there is still no ownership check.'
            },
            {
                question: 'What sensitive secret did transcript 1.txt expose?',
                options: [
                    'Carlos\'s plaintext password shared during support chat',
                    'The server\'s TLS private key',
                    'The database administrator\'s home address'
                ],
                correctIndex: 0,
                explanation: 'Correct! Transcript 1.txt revealed Carlos\'s password in plaintext, enabling account takeover.'
            }
        ]
    },

    // =========================================================================
    // ACT 3 · Chapters 12–13: Workflow & Header Trust Flaws
    // =========================================================================
    {
        id: 'lab-12',
        number: '12',
        level: 'PRACTITIONER',
        title: 'Multi-step process with no access control on one step',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-multi-step-process-with-no-access-control-on-one-step',
        httpMethod: 'POST',
        endpointPrefix: '/admin-roles',
        filterBadge: 'STEP BYPASS',
        telemetryMode: 'workflow-state',
        backendFile: 'role_workflow.php',
        roadmapBadge: 'WORKFLOW STEP SKIP',
        roadmapSummary: 'Learn why multi-screen wizards break when only the first step checks who is allowed to proceed.',
        storyChapter: 'Act 3 · Chapter 12: Guarding the Entrance, Leaving the Exit Open',
        storyTitle: 'Multi-Step Workflow State Skip',
        objective: 'Skip Step 1 (which blocks non-admins) and submit the Step 2 confirmation directly: username=wiener&action=upgrade&confirmed=true (or step=2&confirmed=true).',
        sandboxGoal: 'Promote wiener without Step 1',
        storyBridge: 'Welcome to Act 3! The devs rebuilt role promotions as a two-step wizard: Step 1 asks "Are you an Admin?", then shows a Step 2 "Confirm?" button. They guarded Step 1—and forgot to re-check your role on Step 2!',
        defenderReaction: 'Dev Log: "Regular users get stopped with 401 at Step 1, so they can never reach the Step 2 confirmation button!"',
        companionDialogue: {
            briefing: 'HTTP requests don\'t have to go in order! Step 1 checks $_SESSION["is_admin"], but Step 2 assumes you already passed Step 1. Send confirmed=true directly!',
            solved: 'Workflow bypassed! You jumped straight to Step 2 and promoted Wiener to Admin. Clear the 2 quiz questions for the Grand Finale!',
            blocked: '401 Unauthorized! Step 1 blocked you because you\'re not an Admin. Skip Step 1 by adding &confirmed=true (or step=2&confirmed=true)!'
        },
        vulnerabilitySummary: 'Promoting a user uses a two-step POST workflow on /admin-roles: Step 1 (no confirmed=true) checks $_SESSION["is_admin"], while Step 2 (confirmed=true) assumes Step 1 already verified the user and skips the admin check.',
        labAnalogy: 'A two-door security checkpoint where Door 1 checks your badge and hands you a "Confirm Entry" slip—but Door 2 never checks if you came through Door 1.',
        bullets: [
            'Step 1 (<code>action=upgrade</code> without confirmation) strictly checks <code>$_SESSION["is_admin"]</code> and rejects regular users with <code>401</code>.',
            'Step 2 (<code>action=upgrade&amp;confirmed=true</code>) mistakenly assumes anyone reaching confirmation already passed Step 1.',
            'Submitting the Step 2 confirmation request directly promotes <code>wiener</code> to administrator.'
        ],
        hint: 'Bypass Step 1 by sending username=wiener&action=upgrade&confirmed=true directly.',
        probes: [
            { label: 'Step 1: username=wiener&action=upgrade (401)', value: 'username=wiener&action=upgrade' },
            { label: '⚡ Step 2: username=wiener&action=upgrade&confirmed=true', value: 'username=wiener&action=upgrade&confirmed=true', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: 'if ($_POST["action"] === "upgrade" && !isset($_POST["confirmed"])) {', active: true },
            { num: 3, code: '    // Step 1: Checks admin session properly', active: false, comment: true },
            { num: 4, code: '    if (!$_SESSION["is_admin"]) { http_response_code(401); die("Admin required"); }', active: true },
            { num: 5, code: '    renderConfirmationForm();', active: true },
            { num: 6, code: '} else if ($_POST["action"] === "upgrade" && $_POST["confirmed"] === "true") {', active: true },
            { num: 7, code: '    // FLAW: Step 2 skips $_SESSION["is_admin"] check, assuming Step 1 ran first!', active: false, comment: true },
            { num: 8, code: '    promoteUser($_POST["username"]); echo "User promoted!";', active: true },
            { num: 9, code: '}', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            const q = input.includes('?') ? input.slice(input.indexOf('?') + 1) : input;
            const params = new URLSearchParams(q);
            const action = (params.get('action') || '').toLowerCase();
            const confirmed = (params.get('confirmed') || '').toLowerCase();
            const step = (params.get('step') || '').toLowerCase();

            if (confirmed === 'true' && (action === 'upgrade' || step === '2')) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Request', value: input, highlight: true },
                        { label: '2. Workflow Branch', value: 'Matched Step 2 (confirmed=true)', highlight: true },
                        { label: '3. Role Verification', value: 'FLAW: Missing! Step 2 assumed Step 1 checked $_SESSION["is_admin"]', status: 'bypassed' },
                        { label: '4. Action Execution', value: 'Wiener promoted to administrator! Lab Solved.', isTarget: true }
                    ],
                    filterSummary: 'STEP 2 AUTHORIZATION BYPASSED',
                    joinedPath: '/admin-roles',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Role Upgraded</h1>\n<p class="text-emerald-400">User wiener has been promoted to administrator! Lab Solved.</p>',
                    activeLines: [1, 6, 8, 9],
                    companionMood: 'solved'
                });
            }

            if (step === '2') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Workflow Branch', value: 'Step 2 requested without confirmed=true' },
                        { label: '2. Missing Flag', value: 'Add &confirmed=true&action=upgrade', status: 'neutral' }
                    ],
                    filterSummary: 'INCOMPLETE STEP 2',
                    joinedPath: '/admin-roles',
                    verdictLabel: 'INCOMPLETE STEP 2',
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\nStep 2 confirmation form requires confirmed=true&action=upgrade.',
                    activeLines: [1, 6],
                    companionMood: 'blocked',
                    companionMessage: 'Close! Add &confirmed=true&action=upgrade to trigger the Step 2 confirmation branch.'
                });
            }

            if (action === 'upgrade' || step === '1') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Workflow Branch', value: 'Step 1 (unconfirmed upgrade)' },
                        { label: '2. Role Verification', value: '$_SESSION["is_admin"] === false', status: 'blocked' },
                        { label: '3. Status', value: '401 Unauthorized' }
                    ],
                    filterSummary: 'STEP 1 BLOCKED',
                    joinedPath: '/admin-roles',
                    output: 'HTTP/1.1 401 Unauthorized\nContent-Type: text/plain\n\nAdmin privileges required to initiate role changes.',
                    activeLines: [1, 2, 4],
                    blocked: true,
                    statusCode: '401 Unauthorized',
                    blockReason: 'Step 1 enforced admin check. Try bypassing directly to Step 2.',
                    companionMood: 'blocked'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Request Body', value: input || '(empty)' },
                    { label: '2. Workflow Parser', value: 'Unrecognized workflow parameters' },
                    { label: '3. Status', value: '400 Bad Request' }
                ],
                filterSummary: 'INVALID WORKFLOW PARAMS',
                joinedPath: '/admin-roles',
                statusCode: '400 Bad Request',
                verdictLabel: '400 BAD REQUEST',
                output: 'HTTP/1.1 400 Bad Request\nContent-Type: text/plain\n\nInvalid workflow parameters. Send action=upgrade (Step 1) or action=upgrade&confirmed=true (Step 2).',
                activeLines: [1],
                companionMood: 'blocked',
                companionMessage: 'Invalid request parameters! Test Step 1 (username=wiener&action=upgrade) or skip straight to Step 2 (username=wiener&action=upgrade&confirmed=true).'
            });
        },
        quizPool: [
            {
                question: 'What false assumption breaks multi-step workflows like this role upgrade?',
                options: [
                    'Assuming that anyone calling Step 2 must have already passed authorization checks in Step 1',
                    'Assuming POST bodies use URL encoding',
                    'Assuming administrators use web browsers'
                ],
                correctIndex: 0,
                explanation: 'Correct! Step 2 blindly trusted that Step 1 had already verified the user, leaving Step 2 completely unguarded.'
            },
            {
                question: 'Why can an attacker skip Step 1 completely on the web?',
                options: [
                    'Every HTTP request is independent; an attacker can send Step 2\'s parameters directly without visiting Step 1',
                    'Web browsers automatically skip Step 1 forms',
                    'Step 1 always returns 200 OK for regular users'
                ],
                correctIndex: 0,
                explanation: 'Correct! Because HTTP requests are stateless, nothing forces a client to send Step 1 before Step 2.'
            },
            {
                question: 'How must developers secure multi-step operations?',
                options: [
                    'Enforce full session role and authorization checks on EVERY step of the workflow',
                    'Hide the Step 2 button inside Step 1\'s HTML response',
                    'Disable the browser Back button with JavaScript'
                ],
                correctIndex: 0,
                explanation: 'Correct! Every single step handler must independently verify the user\'s session and permissions.'
            },
            {
                question: 'Why wasn\'t hiding the Step 2 confirmation button behind Step 1 effective?',
                options: [
                    'Attackers craft direct POST requests with confirmed=true without ever clicking Step 1',
                    'Buttons are automatically clicked by PHP',
                    'HTML forms cannot hide confirmation buttons'
                ],
                correctIndex: 0,
                explanation: 'Correct! An attacker simply sends the Step 2 POST parameters directly to /admin-roles.'
            },
            {
                question: 'What happened in the two-door analogy when Door 2 skipped the badge check?',
                options: [
                    'Anyone walking directly up to Door 2 with a "Confirm" slip was let inside',
                    'Door 1 locked both doors automatically',
                    'Door 2 checked the badge a second time'
                ],
                correctIndex: 0,
                explanation: 'Correct! Skipping the first door and walking straight to Door 2 bypassed the entire checkpoint.'
            }
        ]
    },

    {
        id: 'lab-13',
        number: '13',
        level: 'PRACTITIONER',
        title: 'Referer-based access control',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-referer-based-access-control',
        httpMethod: 'GET',
        endpointPrefix: '/admin-roles',
        filterBadge: 'REFERER SPOOF',
        telemetryMode: 'referer-gate',
        backendFile: 'referer_guard.php',
        roadmapBadge: 'HEADER TRUST FLAW',
        roadmapSummary: 'See why checking where a browser claims it came from is never a safe substitute for verifying who you are.',
        storyChapter: 'Act 3 · Chapter 13: The Finale — "Trust Me, I Came From /admin"',
        storyTitle: 'Referer Header Spoofing Bypass',
        objective: 'Bypass the /admin-roles header check by spoofing Referer: https://academy.net/admin alongside ?username=wiener&action=upgrade (or ?username=carlos&action=delete).',
        sandboxGoal: 'Pass the Referer check on /admin-roles',
        storyBridge: 'Final boss! After we bypassed their multi-step wizard in Lab 12, the devs noticed normal users only reach /admin-roles by clicking a button on /admin. So they wrote a rule: "Allow /admin-roles if the HTTP Referer header says you came from /admin!" (Note: "Referer" is a famous historical HTTP spelling mistake with one "r".) Can you spoof that header?',
        defenderReaction: 'Dev Log: "Only an admin can load /admin, so if HTTP_REFERER contains /admin, the request MUST have come from a real admin!"',
        companionDialogue: {
            briefing: 'The Referer header is just a note written by the client\'s browser! Attach "Referer: https://academy.net/admin" to your request and beat the final chapter!',
            solved: '13 OF 13 CLEARED! You proved that client headers like Referer can never replace server-side session checks. Answer the final 2 quiz questions to claim your Mastery Crown!',
            blocked: '401 Unauthorized! Your request didn\'t carry a Referer header containing "/admin". Append "; Referer: https://academy.net/admin" to spoof it!'
        },
        vulnerabilitySummary: 'The /admin-roles handler attempts to enforce access control by checking whether the HTTP Referer header contains "/admin" instead of checking the user\'s session role. Because attackers control all outgoing request headers, spoofing Referer bypasses the guard.',
        labAnalogy: 'A VIP room attendant who never checks your membership card—only asking "Did you walk through the VIP hallway?" and taking your word for it.',
        bullets: [
            'The HTTP <code>Referer</code> header is an informational browser note meant for analytics/logging, not authentication or authorization.',
            'The server checks <code>$_SERVER["HTTP_REFERER"]</code> for the string <code>/admin</code> instead of verifying the user\'s server-side session role.',
            'Because clients control all outgoing HTTP headers, spoofing <code>Referer: https://academy.net/admin</code> lets a regular user run admin actions on <code>/admin-roles</code>.'
        ],
        hint: 'Add the header Referer: https://academy.net/admin to your /admin-roles request.',
        probes: [
            { label: '/admin-roles?username=carlos&action=delete (401)', value: '/admin-roles?username=carlos&action=delete' },
            { label: '⚡ Spoof Referer: /admin (Upgrade Wiener)', value: '/admin-roles?username=wiener&action=upgrade ; Referer: https://academy.net/admin', isExploit: true },
            { label: '⚡ Spoof Referer: /admin (Delete Carlos)', value: '/admin-roles?username=carlos&action=delete ; Referer: https://academy.net/admin', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: '$referer = $_SERVER["HTTP_REFERER"] ?? "";', active: true },
            { num: 3, code: '// FLAW: Trusts client-supplied Referer header instead of $_SESSION["role"]!', active: false, comment: true },
            { num: 4, code: 'if (strpos($referer, "/admin") === false) {', active: true },
            { num: 5, code: '    http_response_code(401); die("Unauthorized: Referer must be /admin");', active: true },
            { num: 6, code: '}', active: true },
            { num: 7, code: 'handleAdminRoleAction($_GET["username"], $_GET["action"]);', active: true }
        ],
        simulate: (rawInput) => {
            const input = String(rawInput || '').trim();
            // Explicit Referer header pointing to /admin (not /admin-roles)
            const hasAdminReferer = /Referer\s*:\s*[^\r\n;]*\/admin(?=$|\/|\?|#|\s|;)/i.test(input);
            const urlPart = input.split(';')[0].trim();
            const q = urlPart.includes('?') ? urlPart.slice(urlPart.indexOf('?') + 1) : '';
            const params = new URLSearchParams(q);
            const username = (params.get('username') || '').toLowerCase();
            const action = (params.get('action') || '').toLowerCase();

            const isUpgradeWiener = username === 'wiener' && action === 'upgrade';
            const isDeleteCarlos = username === 'carlos' && action === 'delete';

            if (hasAdminReferer && (isDeleteCarlos || isUpgradeWiener)) {
                const outcomeText = isDeleteCarlos
                    ? 'Carlos deleted successfully! Lab Solved.'
                    : 'Wiener upgraded to Administrator! Lab Solved.';

                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Header', value: 'Referer: https://academy.net/admin', highlight: true },
                        { label: '2. Server Check', value: 'strpos($referer, "/admin") !== false (Passed)', status: 'bypassed' },
                        { label: '3. Role Verification', value: 'None! Assumed Referer proves admin authorization', highlight: true },
                        { label: '4. Action Result', value: outcomeText, isTarget: true }
                    ],
                    filterSummary: 'REFERER HEADER SPOOFED',
                    joinedPath: input,
                    isTarget: true,
                    output: `HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Admin Action Completed</h1>\n<p class="text-emerald-400">${outcomeText}</p>`,
                    activeLines: [1, 2, 4, 7],
                    companionMood: 'solved'
                });
            }

            if (hasAdminReferer) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Injected Header', value: 'Referer: /admin', highlight: true },
                        { label: '2. Server Check', value: 'Referer header check passed', status: 'bypassed' },
                        { label: '3. Missing Params', value: 'Include username=wiener&action=upgrade or username=carlos&action=delete' }
                    ],
                    filterSummary: 'REFERER ACCEPTED',
                    joinedPath: input,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\nAdmin endpoint unlocked via Referer! Supply username=wiener&action=upgrade or username=carlos&action=delete.',
                    activeLines: [1, 2, 4, 7],
                    companionMood: 'briefing',
                    companionMessage: 'Referer spoof accepted! Include username=wiener&action=upgrade or username=carlos&action=delete.'
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Request', value: input || '(empty)' },
                    { label: '2. Referer Check', value: 'strpos($referer, "/admin") === false', status: 'blocked' },
                    { label: '3. Decision', value: '401 Unauthorized' }
                ],
                filterSummary: 'MISSING ADMIN REFERER',
                joinedPath: input,
                output: 'HTTP/1.1 401 Unauthorized\nContent-Type: text/plain\n\nUnauthorized: Referer header must originate from /admin.',
                activeLines: [1, 2, 4, 5],
                blocked: true,
                statusCode: '401 Unauthorized',
                blockReason: 'Server requires Referer header containing /admin.',
                companionMood: 'blocked'
            });
        },
        quizPool: [
            {
                question: 'Why is checking the HTTP Referer header unsafe for access control?',
                options: [
                    'All HTTP headers are sent by the client and can be freely forged or modified',
                    'Referer headers can only be sent over POST requests',
                    'Servers cannot read HTTP headers starting with R'
                ],
                correctIndex: 0,
                explanation: 'Correct! Clients control all outgoing HTTP headers, so anyone can forge a trusted Referer value.'
            },
            {
                question: 'What was the Referer header actually designed for?',
                options: [
                    'Informational analytics/logging to note which page linked to a request—never security enforcement',
                    'Storing encrypted user passwords',
                    'Replacing server-side user sessions'
                ],
                correctIndex: 0,
                explanation: 'Correct! Referer is purely informational metadata for analytics and logging.'
            },
            {
                question: 'Why did the developer\'s assumption ("only admins see /admin, so Referer: /admin proves admin identity") fail?',
                options: [
                    'An attacker does not need to visit /admin to type /admin into the Referer header',
                    'Because /admin uses PHP instead of Node.js',
                    'Because Referer headers are automatically generated by databases'
                ],
                correctIndex: 0,
                explanation: 'Correct! Any client or HTTP tool can type whatever Referer header string the server checks for.'
            },
            {
                question: 'How should /admin-roles actually enforce authorization?',
                options: [
                    'Verify the authenticated user\'s role stored in the server-side session, ignoring Referer',
                    'Check that the Referer header uses HTTPS',
                    'Require the Referer header to match /admin-roles'
                ],
                correctIndex: 0,
                explanation: 'Correct! Authorization must rely solely on server-side session identity and role checks.'
            },
            {
                question: 'What happens when a normal user calls /admin-roles without a /admin Referer header?',
                options: [
                    'The server rejects it with 401 Unauthorized',
                    'The server redirects to /robots.txt',
                    'The server upgrades the user automatically'
                ],
                correctIndex: 0,
                explanation: 'Correct! Without the spoofed header containing /admin, the vulnerable guard returns 401 Unauthorized.'
            }
        ]
    }
];
