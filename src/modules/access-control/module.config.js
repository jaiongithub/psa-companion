/**
 * Access Control Vulnerabilities Module Configuration
 * Domain: Access Control / Broken Authorization
 * Contains 13 sequentially numbered PortSwigger Academy labs with illustrative backend authorization models and quiz pools.
 */

export const moduleMetadata = {
    slug: 'access-control',
    name: 'Access Control Vulnerabilities',
    tagline: 'Vertical privilege escalation, horizontal IDOR, multi-step workflow bypasses & routing overrides',
    category: 'Server-Side Vulnerabilities',
    difficulty: 'PRACTITIONER',
    labCount: 13,
    commonMission: {
        title: 'Common Mission Objective',
        badge: 'ALL 13 LABS',
        description: 'Bypass flawed access controls to perform unauthorized administrative operations (delete user carlos) or exfiltrate private peer credentials:',
        targetPath: 'delete?username=carlos',
        targetLabel: 'PRIVILEGE ESCALATION'
    }
};

export const fundamentals = {
    title: 'Fundamentals & Authorization Models',
    subtitle: 'Authentication vs Authorization, Vertical & Horizontal Escalation, and IDOR',
    pillars: [
        {
            number: '01',
            title: 'What is Broken Access Control?',
            color: 'text-sky-400',
            description: 'Authentication verifies <em>who</em> a user is (e.g. logging in with credentials), while Authorization determines <em>what</em> they are permitted to do. Broken access control occurs when an application fails to enforce these boundaries server-side, allowing users to view, modify, or delete resources outside their intended privileges.'
        },
        {
            number: '02',
            title: 'The Hotel Keycard Analogy',
            color: 'text-emerald-400',
            description: 'Imagine checking into a hotel and receiving a keycard for Room 204. If your keycard unexpectedly opens the Penthouse Presidential Suite, that is <strong>Vertical Privilege Escalation</strong> (ordinary user to admin). If your keycard opens Room 205 and Room 206 next door, that is <strong>Horizontal Escalation / IDOR</strong> (accessing a peer\'s private data).'
        },
        {
            number: '03',
            title: 'The Golden Rule of Authorization',
            color: 'text-amber-400',
            description: 'Never trust user-supplied parameters to make authorization decisions. Whenever an application relies on client-controlled values (such as <code class="text-slate-200">role=admin</code> cookies, hidden inputs, predictable ID numbers, HTTP methods, or the <code class="text-slate-200">Referer</code> header), attackers can modify these values to completely circumvent security.'
        }
    ]
};

export const labs = [
    {
        id: 'lab-1',
        number: '01',
        level: 'APPRENTICE',
        title: 'Unprotected admin functionality',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-unprotected-admin-functionality',
        httpMethod: 'GET',
        endpointPrefix: '',
        filterBadge: 'UNPROTECTED PATH',
        backendFile: 'admin_controller.py',
        bullets: [
            'The application hosts sensitive administrative functionality on an unlinked path: <code>/administrator-panel</code>.',
            'The path is inadvertently disclosed to search engine crawlers in the publicly accessible <code>/robots.txt</code> file.',
            'No server-side authentication or role check is performed when accessing the panel or executing <code>/administrator-panel/delete?username=carlos</code>.'
        ],
        hint: 'Inspect /robots.txt to discover the hidden administrative endpoint, then invoke the user deletion parameter for carlos.',
        probes: [
            { label: '/robots.txt', value: '/robots.txt' },
            { label: '/administrator-panel', value: '/administrator-panel' },
            { label: '⚡ /administrator-panel/delete?username=carlos', value: '/administrator-panel/delete?username=carlos', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '@app.route("/administrator-panel/delete")', active: true },
            { num: 2, code: 'def delete_user():', active: true },
            { num: 3, code: '    # Flaw: No @require_admin decorator or session role check!', active: false, comment: true },
            { num: 4, code: '    target_user = request.args.get("username")', active: true },
            { num: 5, code: '    db.delete_user(target_user)', active: true },
            { num: 6, code: '    return jsonify({"status": f"User {target_user} deleted successfully"})', active: true }
        ],
        simulate: (rawInput) => {
            const isRobots = /robots\.txt/.test(rawInput);
            const isPanel = /\/administrator-panel\/?$/.test(rawInput);
            const isDeleteCarlos = /administrator-panel\/delete.*username=carlos/.test(rawInput);

            if (isDeleteCarlos) {
                return {
                    steps: [
                        { label: '1. Request URI', value: rawInput, highlight: true },
                        { label: '2. Route Match', value: '/administrator-panel/delete', highlight: true },
                        { label: '3. Role Verification', value: 'NONE (Direct Execution)', status: 'bypassed' },
                        { label: '4. Action Output', value: 'User carlos purged from database', isTarget: true }
                    ],
                    filterSummary: 'UNAUTHENTICATED DELETE',
                    joinedPath: rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "status": "success",\n  "action": "user_deleted",\n  "target": "carlos",\n  "message": "User carlos deleted successfully. Lab Solved!"\n}',
                    activeLines: [1, 2, 4, 5, 6],
                    blocked: false
                };
            }

            if (isPanel) {
                return {
                    steps: [
                        { label: '1. Request URI', value: rawInput, highlight: true },
                        { label: '2. Route Match', value: '/administrator-panel', highlight: true },
                        { label: '3. Authorization Gate', value: 'Missing @require_admin', status: 'bypassed' },
                        { label: '4. View Rendered', value: 'Admin Panel (Delete Carlos action exposed)' }
                    ],
                    filterSummary: 'PANEL ACCESSED',
                    joinedPath: rawInput,
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Administrator Panel</h1>\n<ul>\n  <li>wiener (User) - <a href="/administrator-panel/delete?username=wiener">Delete</a></li>\n  <li>carlos (User) - <a href="/administrator-panel/delete?username=carlos">Delete</a></li>\n</ul>',
                    activeLines: [1, 2, 6],
                    blocked: false
                };
            }

            if (isRobots) {
                return {
                    steps: [
                        { label: '1. Request URI', value: '/robots.txt' },
                        { label: '2. Static File', value: 'robots.txt found in web root' },
                        { label: '3. Crawler Directive', value: 'Disallow: /administrator-panel', status: 'neutral' },
                        { label: '4. Disclosed Endpoint', value: '/administrator-panel' }
                    ],
                    filterSummary: 'ROBOTS DISCLOSURE',
                    joinedPath: '/robots.txt',
                    canonicalPath: null,
                    output: 'User-agent: *\nDisallow: /administrator-panel',
                    activeLines: [1],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Request URI', value: rawInput },
                    { label: '2. Routing Dispatch', value: 'Default Public Controller' },
                    { label: '3. Authorization Check', value: 'Public view (No admin privileges required)' },
                    { label: '4. Response', value: 'CyberShop Storefront 200 OK' }
                ],
                filterSummary: 'PUBLIC ROUTE',
                joinedPath: rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 200 OK\n\n<h1>Welcome to CyberShop</h1><p>Browse our catalog or sign in.</p>',
                activeLines: [1],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why is relying on /robots.txt to hide sensitive endpoints considered an insecure anti-pattern ("security through obscurity")?',
                options: [
                    'Because robots.txt is completely public; attackers deliberately inspect it to find sensitive directories disallowed to web crawlers',
                    'Because search engines automatically convert robots.txt into administrative passwords',
                    'Because robots.txt can only be read by Google Chrome'
                ],
                correctIndex: 0,
                explanation: 'Correct! robots.txt is publicly fetchable by anyone. Listing secret admin URLs inside it acts as an open roadmap for attackers.'
            },
            {
                question: 'What is the correct architectural way to secure administrative endpoints like /administrator-panel?',
                options: [
                    'Implement strict server-side middleware verifying the authenticated user session holds the "ADMIN" role before executing the route handler',
                    'Obfuscate the URL path by changing it to /secret-admin-folder-do-not-open',
                    'Hide the link in CSS using display: none'
                ],
                correctIndex: 0,
                explanation: 'Correct! Server-side role validation must gate every privileged route, regardless of whether the URL is known or hidden.'
            },
            {
                question: 'What type of access control vulnerability allows an unauthenticated visitor to invoke /admin/delete?username=carlos?',
                options: [
                    'Vertical Privilege Escalation (unauthenticated user executing administrative operations)',
                    'Horizontal IDOR',
                    'Cross-Site Request Forgery (CSRF) only'
                ],
                correctIndex: 0,
                explanation: 'Correct! Gaining access to higher-privilege administrative functionality from an unauthenticated or lower-tier role is Vertical Privilege Escalation.'
            },
            {
                question: 'Which HTTP status code should a properly secured backend return when an unauthenticated user requests /administrator-panel?',
                options: [
                    '401 Unauthorized (or 302 redirect to /login)',
                    '200 OK with an empty page',
                    '500 Internal Server Error'
                ],
                correctIndex: 0,
                explanation: 'Correct! The server must reject unauthenticated requests with 401 Unauthorized (or redirect to authentication) and authenticated unauthorized requests with 403 Forbidden.'
            },
            {
                question: 'Why does removing the administrative link from navigation HTML fail to prevent exploitation?',
                options: [
                    'Because removing a link only affects UI rendering; attackers can still forge the HTTP request directly to the backend endpoint',
                    'Because web browsers automatically generate missing links',
                    'Because HTML cannot be parsed by clients'
                ],
                correctIndex: 0,
                explanation: 'Correct! Client UI visibility is not a security boundary. An attacker can directly construct and send requests to the backend URL.'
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
        backendFile: 'frontend_router.js',
        bullets: [
            'The admin panel path is randomized (e.g., <code>/admin-dx9m2k</code>) in an attempt to prevent brute-forcing.',
            'However, client-side JavaScript on the main page leaks the URL in a global variable (e.g. <code>var adminPath = "/admin-dx9m2k";</code>).',
            'Once discovered, the administrative endpoint lacks server-side authorization checks and executes deletion requests directly.'
        ],
        hint: 'View page source or inspect client-side JavaScript scripts to discover the obfuscated admin URL variable, then delete carlos.',
        probes: [
            { label: 'GET / (View Source)', value: '/' },
            { label: 'GET /admin-dx9m2k', value: '/admin-dx9m2k' },
            { label: '⚡ /admin-dx9m2k/delete?username=carlos', value: '/admin-dx9m2k/delete?username=carlos', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: 'app.get("/admin-:token/delete", (req, res) => {', active: true },
            { num: 2, code: '  // Flaw: Verifies token existence in route, but never verifies user session role!', active: false, comment: true },
            { num: 3, code: '  if (req.params.token === serverConfig.ADMIN_TOKEN) {', active: true },
            { num: 4, code: '    const target = req.query.username;', active: true },
            { num: 5, code: '    userService.delete(target);', active: true },
            { num: 6, code: '    return res.json({ success: true, deleted: target });', active: true },
            { num: 7, code: '  }', active: true }
        ],
        simulate: (rawInput) => {
            const isDeleteCarlos = /\/admin-[a-zA-Z0-9_-]+\/delete.*username=carlos/.test(rawInput);
            const isAdminPath = /\/admin-[a-zA-Z0-9_-]+\/?$/.test(rawInput);
            const isRoot = rawInput === '/' || rawInput === '';

            if (isDeleteCarlos) {
                return {
                    steps: [
                        { label: '1. Request URI', value: rawInput, highlight: true },
                        { label: '2. Token Route Match', value: 'Obfuscated token matches server config', highlight: true },
                        { label: '3. Role Verification', value: 'Skipped (Token in URL was trusted as authorization!)', status: 'bypassed' },
                        { label: '4. Execution Result', value: 'Carlos deleted successfully', isTarget: true }
                    ],
                    filterSummary: 'UNPREDICTABLE URL BYPASSED',
                    joinedPath: rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "success": true,\n  "deleted": "carlos",\n  "message": "User carlos deleted successfully. Lab Solved!"\n}',
                    activeLines: [1, 3, 4, 5, 6],
                    blocked: false
                };
            }

            if (isAdminPath) {
                return {
                    steps: [
                        { label: '1. Request URI', value: rawInput, highlight: true },
                        { label: '2. Route Match', value: 'Unpredictable admin panel path', highlight: true },
                        { label: '3. Authorization', value: 'No session verification', status: 'bypassed' },
                        { label: '4. Panel State', value: 'Admin Panel rendered with user deletion buttons' }
                    ],
                    filterSummary: 'HIDDEN PANEL ACCESSED',
                    joinedPath: rawInput,
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\n\n<h1>Admin Controls (/admin-dx9m2k)</h1>\n<a href="/admin-dx9m2k/delete?username=carlos">Delete Carlos</a>',
                    activeLines: [1, 3, 6],
                    blocked: false
                };
            }

            if (isRoot) {
                return {
                    steps: [
                        { label: '1. Request URI', value: 'GET /' },
                        { label: '2. HTML Source', value: 'Inspect client-side script block' },
                        { label: '3. Leaked Identifier', value: 'var adminPath = "/admin-dx9m2k";', highlight: true },
                        { label: '4. Vulnerability Quirk', value: 'Client JS leaks hidden server path' }
                    ],
                    filterSummary: 'JS SOURCE LEAK',
                    joinedPath: '/',
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<script>\n  var isAdmin = false;\n  var adminPath = "/admin-dx9m2k";\n  if (isAdmin) { renderAdminLink(adminPath); }\n</script>\n<p>Welcome to CyberShop!</p>',
                    activeLines: [1],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Request URI', value: rawInput },
                    { label: '2. Router Lookup', value: 'Endpoint not recognized' },
                    { label: '3. Status', value: '404 Not Found' }
                ],
                filterSummary: 'NOT FOUND',
                joinedPath: rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 404 Not Found\n\nCannot GET ' + rawInput,
                activeLines: [1],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why does embedding an unpredictable URL (like /admin-dx9m2k) in client JavaScript fail as a security control?',
                options: [
                    'Because anything delivered to the user\'s browser can be inspected via View Source or browser DevTools',
                    'Because JavaScript cannot store strings containing numbers',
                    'Because search engines convert all JavaScript variables into public tweets'
                ],
                correctIndex: 0,
                explanation: 'Correct! The client environment is fully untrusted. Any secrets, tokens, or paths sent to client JavaScript are trivially readable.'
            },
            {
                question: 'What architectural mistake occurred when developers assumed knowing /admin-dx9m2k was sufficient proof of authorization?',
                options: [
                    'Confusing possession of a secret URL with possession of an authenticated administrative session (Capability URL fallacy)',
                    'Failing to compile JavaScript into binary assembly',
                    'Using HTTP GET instead of HTTP POST'
                ],
                correctIndex: 0,
                explanation: 'Correct! Treating a URL as a secret token without validating session identity allows anyone who learns the URL to execute privileged commands.'
            },
            {
                question: 'Which tool in browser Developer Tools is most helpful for finding leaked endpoints in frontend code?',
                options: [
                    'The Sources / Debugger tab (or searching all files via Ctrl+Shift+F)',
                    'The Performance Profiler',
                    'The Color Picker'
                ],
                correctIndex: 0,
                explanation: 'Correct! Searching global scripts and source files allows security researchers to identify hardcoded routes and leaked admin variables.'
            },
            {
                question: 'How should frontend code conditionally display administrative buttons without leaking endpoints to ordinary users?',
                options: [
                    'Do not send administrative UI elements or route definitions to unauthorized clients at all; render them only after server verifies session role',
                    'Obfuscate variable names with base64',
                    'Disable right-clicking with JavaScript'
                ],
                correctIndex: 0,
                explanation: 'Correct! The server should never send administrative markup or route paths to unauthorized users.'
            },
            {
                question: 'If a backend endpoint /admin-token requires an unpredictable token in the path, what else must the server verify?',
                options: [
                    'The server must verify that the requesting user\'s authenticated session token possesses the required administrator role in the database',
                    'The server must verify that the browser is running on Windows',
                    'The server must check the user\'s screen resolution'
                ],
                correctIndex: 0,
                explanation: 'Correct! Access control must always be tied to the authenticated user identity and role stored securely server-side.'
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
        backendFile: 'auth_middleware.php',
        bullets: [
            'Upon logging in, the server sets a cookie determining privilege: <code>Admin=false</code>.',
            'When a request arrives for <code>/admin</code>, the backend inspects the cookie value instead of checking database session records.',
            'Modifying the cookie to <code>Admin=true</code> elevates privileges to administrator, unlocking <code>/admin/delete?username=carlos</code>.'
        ],
        hint: 'Use browser DevTools or Burp Suite to alter your "Admin" cookie value from "false" to "true", access /admin, and delete carlos.',
        probes: [
            { label: 'Cookie: Admin=false', value: 'Cookie: Admin=false' },
            { label: '⚡ Cookie: Admin=true', value: 'Cookie: Admin=true', isExploit: true },
            { label: '⚡ /admin/delete?username=carlos [Admin=true]', value: '/admin/delete?username=carlos ; Cookie: Admin=true', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: '$isAdmin = isset($_COOKIE["Admin"]) && $_COOKIE["Admin"] === "true";', active: true },
            { num: 3, code: '// Flaw: Trusting client-supplied cookie instead of server-side session variable!', active: false, comment: true },
            { num: 4, code: 'if (!$isAdmin) {', active: true },
            { num: 5, code: '    http_response_code(401); die("Unauthorized: Admin privileges required");', active: true },
            { num: 6, code: '}', active: true },
            { num: 7, code: 'if (isset($_GET["delete"])) { deleteUser($_GET["delete"]); echo "User deleted"; }', active: true }
        ],
        simulate: (rawInput) => {
            const hasAdminTrue = /Admin\s*=\s*true/i.test(rawInput);
            const isDeleteCarlos = /delete.*username=carlos|delete=carlos/i.test(rawInput);

            if (hasAdminTrue && isDeleteCarlos) {
                return {
                    steps: [
                        { label: '1. Injected Cookie', value: 'Admin=true', highlight: true },
                        { label: '2. Server Parser', value: '$_COOKIE["Admin"] evaluated to boolean TRUE', status: 'bypassed' },
                        { label: '3. Role Gate', value: 'Elevated: Granted Administrator Privileges', highlight: true },
                        { label: '4. Action Execution', value: 'Carlos deleted successfully', isTarget: true }
                    ],
                    filterSummary: 'PRIVILEGE ESCALATED VIA COOKIE',
                    joinedPath: rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nSet-Cookie: Admin=true\n\n<h1>Admin Dashboard</h1>\n<p class="text-emerald-400">User carlos successfully deleted! Lab Solved.</p>',
                    activeLines: [1, 2, 7],
                    blocked: false
                };
            }

            if (hasAdminTrue) {
                return {
                    steps: [
                        { label: '1. Injected Cookie', value: 'Admin=true', highlight: true },
                        { label: '2. Server Parser', value: '$_COOKIE["Admin"] evaluated to boolean TRUE', status: 'bypassed' },
                        { label: '3. Role Gate', value: 'Elevated: Granted Administrator Privileges', highlight: true },
                        { label: '4. Dashboard View', value: 'Admin Panel Unlocked' }
                    ],
                    filterSummary: 'ADMIN UNLOCKED',
                    joinedPath: rawInput,
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\n\n<h1>Welcome Administrator!</h1>\n<p>Actions: <a href="/admin/delete?username=carlos">Delete carlos</a></p>',
                    activeLines: [1, 2, 7],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Client Cookie', value: 'Admin=false' },
                    { label: '2. Role Gate', value: '$_COOKIE["Admin"] !== "true"', status: 'blocked' },
                    { label: '3. Decision', value: '401 Unauthorized' }
                ],
                filterSummary: 'UNAUTHORIZED (ADMIN=FALSE)',
                joinedPath: rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 401 Unauthorized\nContent-Type: text/plain\n\nUnauthorized: Administrator privileges required to access this resource.',
                activeLines: [1, 2, 4, 5],
                blocked: true,
                statusCode: '401 Unauthorized',
                blockReason: 'Cookie Admin is set to false. Server requires Admin=true.'
            };
        },
        quizPool: [
            {
                question: 'Why is storing a user\'s authorization role in an unencrypted, unsigned cookie like "Admin=false" dangerous?',
                options: [
                    'Because HTTP cookies reside entirely on the user\'s machine, allowing the user to edit the cookie to "Admin=true" using browser tools',
                    'Because cookies can only store numeric values, not booleans',
                    'Because cookies expire every 60 seconds automatically'
                ],
                correctIndex: 0,
                explanation: 'Correct! The client owns and controls all cookie values sent in HTTP headers. If cookies are not cryptographically signed (or stored server-side), users can tamper with them freely.'
            },
            {
                question: 'Where should user privilege roles (e.g. "USER", "ADMIN") be verified and maintained in a secure web application?',
                options: [
                    'In the server-side database or session store associated with an unforgeable cryptographically random session ID',
                    'In a hidden form input field on the page',
                    'In a query parameter like ?role=admin'
                ],
                correctIndex: 0,
                explanation: 'Correct! Roles must be looked up server-side from a trusted database or encrypted, signed session token that the client cannot tamper with.'
            },
            {
                question: 'If stateless JWT tokens are used to convey user roles, what must the server do on every request?',
                options: [
                    'Verify the cryptographic signature of the JWT using a secure server-side secret key before trusting any payload claims',
                    'Trust the JWT payload without checking signature',
                    'Convert the JWT into a cookie named Admin'
                ],
                correctIndex: 0,
                explanation: 'Correct! In stateless token systems, the server must strictly verify the cryptographic signature to ensure the payload (and role) was not altered.'
            },
            {
                question: 'What is the security risk of setting cookies with HttpOnly=false when they store sensitive flags?',
                options: [
                    'Client-side JavaScript (e.g. through Cross-Site Scripting) can read and alter the cookie',
                    'The browser cannot send the cookie over HTTPS',
                    'The cookie is blocked by firewalls'
                ],
                correctIndex: 0,
                explanation: 'Correct! The HttpOnly flag prevents client JavaScript from accessing document.cookie, mitigating XSS token theft.'
            },
            {
                question: 'What term describes an ordinary user elevating their privileges to administrator by tampering with parameters?',
                options: [
                    'Vertical Privilege Escalation',
                    'Horizontal IDOR',
                    'Server-Side Request Forgery'
                ],
                correctIndex: 0,
                explanation: 'Correct! Escalating from a low-privilege tier to a higher-privilege administrative tier is Vertical Privilege Escalation.'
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
        backendFile: 'profile_service.js',
        bullets: [
            'The profile update feature allows users to change their email by submitting a JSON payload: <code>{"email":"wiener@..."}</code>.',
            'The server uses mass assignment (e.g., <code>Object.assign(user, req.body)</code>), blindly binding all submitted JSON fields directly to the user object in the database.',
            'Injecting <code>"roleid": 2</code> into the JSON payload changes the user\'s role to administrator, granting access to <code>/admin/delete?username=carlos</code>.'
        ],
        hint: 'Inspect the change-email POST request. Add "roleid": 2 to the JSON body, send the request, access /admin, and delete carlos.',
        probes: [
            { label: '{"email":"wiener@normal-user.net"}', value: '{"email":"wiener@normal-user.net"}' },
            { label: '⚡ {"email":"wiener@normal-user.net","roleid":2}', value: '{"email":"wiener@normal-user.net","roleid":2}', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: 'app.post("/my-account/change-email", async (req, res) => {', active: true },
            { num: 2, code: '  const user = await User.findById(req.session.userId);', active: true },
            { num: 3, code: '  // Flaw: Mass Assignment! Blindly copies all JSON keys into user entity', active: false, comment: true },
            { num: 4, code: '  Object.assign(user, req.body); // e.g. overwrites user.roleid', active: true },
            { num: 5, code: '  await user.save();', active: true },
            { num: 6, code: '  return res.json({ success: true, email: user.email, roleid: user.roleid });', active: true },
            { num: 7, code: '});', active: true }
        ],
        simulate: (rawInput) => {
            const hasRoleid2 = /"roleid"\s*:\s*2/.test(rawInput);

            if (hasRoleid2) {
                return {
                    steps: [
                        { label: '1. Injected JSON Body', value: rawInput, highlight: true },
                        { label: '2. Mass Assignment Sink', value: 'Object.assign(user, req.body) executed', status: 'bypassed' },
                        { label: '3. DB Entity Mutation', value: 'user.roleid updated from 1 (User) to 2 (Admin)', highlight: true },
                        { label: '4. Elevated Privilege', value: 'Admin Panel Unlocked -> carlos deleted', isTarget: true }
                    ],
                    filterSummary: 'MASS ASSIGNMENT: ROLEID=2',
                    joinedPath: rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "success": true,\n  "email": "wiener@normal-user.net",\n  "roleid": 2,\n  "role": "Administrator",\n  "admin_url": "/admin",\n  "message": "User elevated. carlos deleted successfully. Lab Solved!"\n}',
                    activeLines: [1, 2, 4, 5, 6, 7],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Standard JSON Body', value: rawInput },
                    { label: '2. Mass Assignment', value: 'Only email field modified' },
                    { label: '3. Current Role', value: 'roleid: 1 (Standard User)' },
                    { label: '4. Privilege State', value: 'No administrative elevation' }
                ],
                filterSummary: 'NORMAL EMAIL UPDATE',
                joinedPath: rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "success": true,\n  "email": "wiener@normal-user.net",\n  "roleid": 1\n}',
                activeLines: [1, 2, 4, 5, 6, 7],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'What vulnerability occurs when an application binds incoming client JSON fields directly to internal domain model properties without filtering?',
                options: [
                    'Mass Assignment (or Over-Posting / Auto-Binding)',
                    'Cross-Site Scripting (XSS)',
                    'SQL Injection'
                ],
                correctIndex: 0,
                explanation: 'Correct! Mass Assignment allows attackers to overwrite internal object fields (like role, permissions, is_admin, or balance) simply by including them in request payloads.'
            },
            {
                question: 'How do modern web frameworks (such as Rails, Spring, or NestJS) defend against Mass Assignment attacks?',
                options: [
                    'Using Data Transfer Objects (DTOs) with strict property whitelisting (strong parameters), ignoring unapproved fields',
                    'Requiring all JSON keys to be written in uppercase',
                    'Converting JSON into XML before saving'
                ],
                correctIndex: 0,
                explanation: 'Correct! Explicit property whitelisting ensures that only explicitly permitted fields (like email or displayName) can be modified by the user.'
            },
            {
                question: 'Why did injecting "roleid": 2 grant administrative privileges in this lab?',
                options: [
                    'Because the backend model mapped roleid=2 to the administrator role, and Object.assign wrote roleid=2 directly to the user record in the database',
                    'Because 2 is the default port number for SSH',
                    'Because JSON numbers cannot be validated by JavaScript'
                ],
                correctIndex: 0,
                explanation: 'Correct! The database schema stores role levels as integers, and the lack of parameter filtering allowed the client to overwrite their own role level.'
            },
            {
                question: 'Which of the following is another dangerous parameter often vulnerable to Mass Assignment in account profiles?',
                options: [
                    'is_verified, credits, account_balance, or permissions array',
                    'user-agent string',
                    'browser timezone'
                ],
                correctIndex: 0,
                explanation: 'Correct! Any internal state attributes (verification flags, account balances, subscription tiers) can be abused if mass assignment is present.'
            },
            {
                question: 'True or False: Using ORMs like Prisma, Hibernate, or TypeORM automatically protects against Mass Assignment without developer configuration.',
                options: [
                    'False: Developers must explicitly configure whitelist validation or DTO mapping; ORMs will otherwise update whatever properties are passed to update()',
                    'True: ORMs automatically detect hacker intent'
                ],
                correctIndex: 0,
                explanation: 'Correct! ORMs simply execute database commands. If developers pass unsanitized req.body into ORM update functions, mass assignment occurs.'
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
        endpointPrefix: '/',
        filterBadge: 'HEADER OVERRIDE',
        backendFile: 'reverse_proxy.conf',
        bullets: [
            'A front-end reverse proxy inspects request URLs and blocks access to any path starting with <code>/admin</code>.',
            'However, the backend framework (e.g. Spring Boot or Express) supports custom URL rewrite headers such as <code>X-Original-URL</code> or <code>X-Rewrite-URL</code>.',
            'Requesting <code>GET /</code> with <code>X-Original-URL: /admin/delete?username=carlos</code> bypasses the front-end filter while executing the admin deletion on the backend.'
        ],
        hint: 'Send a GET request to / with the header "X-Original-URL: /admin/delete?username=carlos" to bypass front-end path restrictions.',
        probes: [
            { label: 'GET /admin (Blocked by WAF)', value: '/admin' },
            { label: '⚡ GET / with X-Original-URL: /admin', value: '/ ; X-Original-URL: /admin', isExploit: true },
            { label: '⚡ GET / with X-Original-URL: /admin/delete?username=carlos', value: '/ ; X-Original-URL: /admin/delete?username=carlos', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '# Front-end Reverse Proxy Rule (Nginx / Cloudflare):', active: true },
            { num: 2, code: 'location /admin { deny all; return 403; } # Only checks request line URI!', active: true },
            { num: 3, code: '', active: false },
            { num: 4, code: '// Back-end Application Framework (Spring Boot / Express):', active: true },
            { num: 5, code: 'const targetPath = req.headers["x-original-url"] || req.path;', active: true },
            { num: 6, code: 'router.dispatch(targetPath); // Dispatches /admin/delete bypassing proxy filter!', active: true }
        ],
        simulate: (rawInput) => {
            const hasXOriginalUrl = /X-Original-URL:\s*\/admin/i.test(rawInput);
            const isDeleteCarlos = /delete.*username=carlos/i.test(rawInput);
            const isDirectAdmin = /^\/admin/i.test(rawInput) && !hasXOriginalUrl;

            if (isDirectAdmin) {
                return {
                    steps: [
                        { label: '1. Request URI', value: rawInput },
                        { label: '2. Front-End Proxy Filter', value: 'Matched "location /admin" -> DENY', status: 'blocked' },
                        { label: '3. Verdict', value: '403 Forbidden (Blocked by Reverse Proxy)' }
                    ],
                    filterSummary: 'PROXY BLOCKED (403)',
                    joinedPath: rawInput,
                    canonicalPath: null,
                    output: 'HTTP/1.1 403 Forbidden\nServer: nginx-waf\nContent-Type: text/plain\n\nAccess Denied: Path /admin is restricted to internal corporate networks.',
                    activeLines: [1, 2],
                    blocked: true,
                    statusCode: '403 Forbidden',
                    blockReason: 'Front-end proxy blocked request because URI starts with /admin.'
                };
            }

            if (hasXOriginalUrl && isDeleteCarlos) {
                return {
                    steps: [
                        { label: '1. Front-End URI Check', value: 'URI is "/" -> ALLOWED by proxy', highlight: true },
                        { label: '2. Header Inspection', value: 'X-Original-URL: /admin/delete?username=carlos', highlight: true },
                        { label: '3. Back-End Rewrite', value: 'Framework router dispatches /admin/delete', status: 'bypassed' },
                        { label: '4. Administrative Action', value: 'Carlos deleted successfully', isTarget: true }
                    ],
                    filterSummary: 'HEADER REWRITE BYPASS',
                    joinedPath: rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\n\n<h1>Admin Action Executed</h1>\n<p>Target user carlos deleted successfully. Lab Solved!</p>',
                    activeLines: [4, 5, 6],
                    blocked: false
                };
            }

            if (hasXOriginalUrl) {
                return {
                    steps: [
                        { label: '1. Front-End URI Check', value: 'URI is "/" -> ALLOWED by proxy', highlight: true },
                        { label: '2. Header Inspection', value: 'X-Original-URL: /admin', highlight: true },
                        { label: '3. Back-End Rewrite', value: 'Framework router dispatches /admin', status: 'bypassed' },
                        { label: '4. Panel State', value: 'Admin Panel Unlocked' }
                    ],
                    filterSummary: 'ADMIN ACCESSED VIA HEADER',
                    joinedPath: rawInput,
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\n\n<h1>Admin Panel</h1>\n<a href="/admin/delete?username=carlos">Delete Carlos</a>',
                    activeLines: [4, 5, 6],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Request URI', value: 'GET /' },
                    { label: '2. Proxy Gate', value: 'Pass-through allowed' },
                    { label: '3. Standard Route', value: 'Public Storefront' }
                ],
                filterSummary: 'NORMAL REQUEST',
                joinedPath: '/',
                canonicalPath: null,
                output: 'HTTP/1.1 200 OK\n\n<h1>Welcome to CyberShop</h1>',
                activeLines: [1, 4],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why do front-end access control filters fail when the back-end supports headers like X-Original-URL or X-Rewrite-URL?',
                options: [
                    'Because the front-end only validates the path in the HTTP request line (e.g. "/"), but the back-end dispatches the path in the header',
                    'Because X-Original-URL automatically encrypts HTTP packets with AES',
                    'Because reverse proxies cannot read HTTP headers'
                ],
                correctIndex: 0,
                explanation: 'Correct! Discrepancies between how the front-end reverse proxy parses requests versus how the backend framework routes them creates an access control bypass.'
            },
            {
                question: 'What is the architectural remedy for X-Original-URL routing discrepancies between reverse proxies and application servers?',
                options: [
                    'Ensure the front-end strips or blocks untrusted client override headers (X-Original-URL, X-Rewrite-URL) before forwarding to back-ends, and enforce auth inside the app itself',
                    'Disable HTTP headers completely',
                    'Change all URLs to random numbers'
                ],
                correctIndex: 0,
                explanation: 'Correct! Proxies must sanitize or strip client-supplied override headers, and applications should enforce role authorization internally.'
            },
            {
                question: 'Which of the following headers is another commonly abused URL override header in Java/PHP frameworks?',
                options: [
                    'X-Rewrite-URL or X-Forwarded-Prefix',
                    'Content-Length',
                    'User-Agent'
                ],
                correctIndex: 0,
                explanation: 'Correct! Both X-Original-URL and X-Rewrite-URL are legacy framework headers frequently abused to bypass proxy URL path filters.'
            },
            {
                question: 'Why is enforcing access control solely at the reverse proxy or API gateway layer risky?',
                options: [
                    'Because proxy-layer rules often rely on URL regexes that can be bypassed by path normalization, encoding tricks, or routing headers',
                    'Because reverse proxies only work on Linux servers',
                    'Because gateways cannot process SSL certificates'
                ],
                correctIndex: 0,
                explanation: 'Correct! Gateway filters lack full application context. Defense-in-depth requires that the application itself enforces authorization on business objects.'
            },
            {
                question: 'What HTTP status code is returned by a front-end WAF when it blocks an unauthorized URL path?',
                options: [
                    '403 Forbidden',
                    '200 OK',
                    '304 Not Modified'
                ],
                correctIndex: 0,
                explanation: 'Correct! HTTP 403 Forbidden indicates the server understood the request but refuses to authorize access.'
            }
        ]
    },

    {
        id: 'lab-6',
        number: '06',
        level: 'PRACTITIONER',
        title: 'Method-based access control can be circumvented',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-method-based-access-control-can-be-circumvented',
        httpMethod: 'POST',
        endpointPrefix: '/admin-roles',
        filterBadge: 'METHOD BYPASS',
        backendFile: 'role_manager.java',
        bullets: [
            'The administrative feature to upgrade user roles is located at <code>/admin-roles</code>.',
            'The security filter strictly enforces role checks on <code>POST</code> requests, but forgets to inspect other HTTP verbs (e.g., <code>GET</code>).',
            'Submitting a <code>GET /admin-roles?username=wiener&action=upgrade</code> bypasses the method check while the underlying servlet still processes the action.'
        ],
        hint: 'Change the HTTP request method from POST to GET (or use method overriding) with parameters username=wiener&action=upgrade.',
        probes: [
            { label: 'POST /admin-roles [wiener/upgrade] (Blocked)', value: 'POST /admin-roles?username=wiener&action=upgrade' },
            { label: '⚡ GET /admin-roles?username=wiener&action=upgrade', value: 'GET /admin-roles?username=wiener&action=upgrade', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '// Security Filter Configuration (Spring Security / Java Servlet):', active: true },
            { num: 2, code: 'http.authorizeRequests()', active: true },
            { num: 3, code: '    .antMatchers(HttpMethod.POST, "/admin-roles").hasRole("ADMIN")', active: true },
            { num: 4, code: '    // Flaw: Only restricts POST! GET requests fall through to permitAll()', active: false, comment: true },
            { num: 5, code: '    .anyRequest().permitAll();', active: true },
            { num: 6, code: '', active: false },
            { num: 7, code: 'protected void doGetOrPost(HttpServletRequest req) { promoteUser(req); }', active: true }
        ],
        simulate: (rawInput) => {
            const isPost = /^POST\b/i.test(rawInput);
            const isGetUpgrade = /^GET\b.*username=wiener.*action=upgrade/i.test(rawInput);

            if (isPost) {
                return {
                    steps: [
                        { label: '1. Request Method', value: 'POST', highlight: true },
                        { label: '2. AntMatcher Filter', value: 'antMatchers(HttpMethod.POST, "/admin-roles")', status: 'blocked' },
                        { label: '3. Role Verification', value: 'Failed: User session lacks ADMIN role' },
                        { label: '4. Decision', value: '401 Unauthorized' }
                    ],
                    filterSummary: 'POST BLOCKED BY SECURITY FILTER',
                    joinedPath: rawInput,
                    canonicalPath: null,
                    output: 'HTTP/1.1 401 Unauthorized\nContent-Type: text/plain\n\nUnauthorized: Only users with role ADMIN can perform POST /admin-roles.',
                    activeLines: [1, 2, 3],
                    blocked: true,
                    statusCode: '401 Unauthorized',
                    blockReason: 'Spring Security rule requires ADMIN role for POST /admin-roles.'
                };
            }

            if (isGetUpgrade) {
                return {
                    steps: [
                        { label: '1. Request Method', value: 'GET', highlight: true },
                        { label: '2. AntMatcher Filter', value: 'Bypassed! Rule only targets POST requests', status: 'bypassed' },
                        { label: '3. Fallback Route', value: '.anyRequest().permitAll() passed request to servlet', highlight: true },
                        { label: '4. Action Execution', value: 'Wiener promoted to Administrator! Lab Solved.', isTarget: true }
                    ],
                    filterSummary: 'METHOD BYPASS (GET UPGRADE)',
                    joinedPath: rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\n\n<h1>Role Updated</h1>\n<p>User wiener has been granted ADMINISTRATOR privileges. Lab Solved!</p>',
                    activeLines: [1, 2, 5, 7],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Request Method', value: 'GET /admin-roles' },
                    { label: '2. Filter Gate', value: 'PermitAll (No action query parameters supplied)' }
                ],
                filterSummary: 'NO UPGRADE PARAMS',
                joinedPath: rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 200 OK\n\n<h1>Role Management</h1>\n<p>Provide username and action parameters.</p>',
                activeLines: [1, 5, 7],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why did changing the HTTP verb from POST to GET bypass the security control?',
                options: [
                    'Because the security rule explicitly checked HttpMethod.POST, leaving other verbs to fall through to a default permitAll() policy',
                    'Because GET requests cannot carry query parameters',
                    'Because browsers automatically authenticate GET requests'
                ],
                correctIndex: 0,
                explanation: 'Correct! When authorization rules bind tightly to specific HTTP methods, alternative verbs that the backend handler still accepts will bypass the restriction.'
            },
            {
                question: 'How should authorization rules be declared in frameworks like Spring Security to prevent verb tampering?',
                options: [
                    'Omit the HTTP method specification to protect the URL pattern across ALL verbs (e.g. antMatchers("/admin-roles").hasRole("ADMIN"))',
                    'Only use POST for all web pages',
                    'Block all GET requests site-wide'
                ],
                correctIndex: 0,
                explanation: 'Correct! Unless specifically intended otherwise, URL path authorization should guard all HTTP verbs by default.'
            },
            {
                question: 'What is "HTTP Method Tampering"?',
                options: [
                    'Submitting requests using different HTTP methods (GET, POST, PUT, DELETE, HEAD) or headers (X-HTTP-Method-Override) to evade method-specific filters',
                    'Modifying network cables with a soldering iron',
                    'Changing the browser font'
                ],
                correctIndex: 0,
                explanation: 'Correct! Method tampering tests whether switching verbs or using method override headers circumvents security filters.'
            },
            {
                question: 'What is the danger of a backend servlet handling both GET and POST requests in the same doGetOrPost() method?',
                options: [
                    'State-changing actions become executable via GET requests, exposing the site to CSRF and method-based access control bypasses',
                    'It slows down server CPU speeds',
                    'It prevents users from bookmarking pages'
                ],
                correctIndex: 0,
                explanation: 'Correct! State-changing actions should strictly require POST/PUT/DELETE with anti-CSRF tokens, never idempotent GET requests.'
            },
            {
                question: 'What header is sometimes used by REST clients to simulate PUT or DELETE over POST?',
                options: [
                    'X-HTTP-Method-Override',
                    'X-Original-URL',
                    'Authorization'
                ],
                correctIndex: 0,
                explanation: 'Correct! X-HTTP-Method-Override instructs supporting frameworks to treat a POST request as the method named in the header.'
            }
        ]
    },

    {
        id: 'lab-7',
        number: '07',
        level: 'APPRENTICE',
        title: 'User ID controlled by request parameter',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-user-id-controlled-by-request-parameter',
        httpMethod: 'GET',
        endpointPrefix: '/my-account?id=',
        filterBadge: 'HORIZONTAL IDOR',
        backendFile: 'account_view.py',
        bullets: [
            'The user profile page displays account details and an API key: <code>/my-account?id=wiener</code>.',
            'The backend reads the <code>id</code> query parameter directly from the URL to load the user profile, completely ignoring the logged-in session identity.',
            'Changing <code>id=wiener</code> to <code>id=carlos</code> discloses Carlos\'s private profile and his API key (Horizontal IDOR).'
        ],
        hint: 'Navigate to your account page (/my-account?id=wiener). Change the id parameter in the URL to carlos to reveal Carlos\'s API key.',
        probes: [
            { label: 'id=wiener (Self)', value: 'wiener' },
            { label: '⚡ id=carlos (Target)', value: 'carlos', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '@app.route("/my-account")', active: true },
            { num: 2, code: 'def user_account():', active: true },
            { num: 3, code: '    # Flaw: Reads user ID from GET param instead of session["user_id"]!', active: false, comment: true },
            { num: 4, code: '    target_username = request.args.get("id")', active: true },
            { num: 5, code: '    user_profile = db.get_user(target_username)', active: true },
            { num: 6, code: '    return render_template("account.html", profile=user_profile)', active: true }
        ],
        simulate: (rawInput) => {
            const isCarlos = /carlos/i.test(rawInput);
            const isWiener = /wiener/i.test(rawInput);

            if (isCarlos) {
                return {
                    steps: [
                        { label: '1. Injected Param', value: 'id=carlos', highlight: true },
                        { label: '2. Ownership Check', value: 'NONE: session["user"] (wiener) != id (carlos) ignored!', status: 'bypassed' },
                        { label: '3. DB Lookup', value: 'db.get_user("carlos") fetched', highlight: true },
                        { label: '4. Exfiltrated API Key', value: 'f4b9319e-a892-4112-9c32-8419dbf29104', isTarget: true }
                    ],
                    filterSummary: 'IDOR: CARLOS API KEY EXFILTRATED',
                    joinedPath: '/my-account?id=' + rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<div class="account-card">\n  <h2>User Profile: carlos</h2>\n  <p>Email: carlos@normal-user.net</p>\n  <p><strong>Your API Key:</strong> <code class="text-emerald-400 font-bold">f4b9319e-a892-4112-9c32-8419dbf29104</code></p>\n</div>',
                    activeLines: [1, 2, 4, 5, 6],
                    blocked: false
                };
            }

            if (isWiener) {
                return {
                    steps: [
                        { label: '1. Injected Param', value: 'id=wiener' },
                        { label: '2. Ownership Check', value: 'Session matches parameter' },
                        { label: '3. DB Lookup', value: 'db.get_user("wiener")' },
                        { label: '4. View Rendered', value: 'Wiener Profile' }
                    ],
                    filterSummary: 'AUTHORIZED OWN PROFILE',
                    joinedPath: '/my-account?id=' + rawInput,
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\n\n<div class="account-card">\n  <h2>User Profile: wiener</h2>\n  <p>Email: wiener@normal-user.net</p>\n  <p>Your API Key: <code>a1b2c3d4-wiener-key-5678</code></p>\n</div>',
                    activeLines: [1, 2, 4, 5, 6],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Injected Param', value: rawInput },
                    { label: '2. DB Lookup', value: 'User does not exist' }
                ],
                filterSummary: 'USER NOT FOUND',
                joinedPath: '/my-account?id=' + rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 404 Not Found\n\nUser not found: ' + rawInput,
                activeLines: [1, 2, 4, 5],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'What is Insecure Direct Object Reference (IDOR)?',
                options: [
                    'A flaw where an application exposes references to database objects (like record IDs) and relies on user input to access them without validating authorization',
                    'A compiler warning about unused variables',
                    'A hardware error on magnetic disk drives'
                ],
                correctIndex: 0,
                explanation: 'Correct! IDOR occurs when an application accepts direct identifiers (like id=104) without verifying that the requesting user owns that object.'
            },
            {
                question: 'What type of access control breach occurs when user A reads user B\'s profile by changing an ID parameter?',
                options: [
                    'Horizontal Privilege Escalation (or Lateral Escalation)',
                    'Vertical Privilege Escalation',
                    'Cross-Site Scripting'
                ],
                correctIndex: 0,
                explanation: 'Correct! Accessing resources belonging to a peer at the same privilege tier is Horizontal Privilege Escalation.'
            },
            {
                question: 'How should the backend securely retrieve a user\'s profile page without exposing an IDOR parameter?',
                options: [
                    'Do not accept an "id" parameter from the request; fetch the user profile using the authenticated user ID stored securely in the server-side session',
                    'Base64-encode the username parameter',
                    'Hide the address bar using JavaScript'
                ],
                correctIndex: 0,
                explanation: 'Correct! The server already knows who is making the request from their authenticated session. Trusting client parameters is unnecessary and dangerous.'
            },
            {
                question: 'If accessing an object by ID is required (e.g. /invoices?id=502), what check must the server perform?',
                options: [
                    'Verify that invoice.owner_id === session.current_user_id (or that user has explicit shared access) before returning data',
                    'Check that the invoice ID is an even number',
                    'Verify that the user is running Firefox'
                ],
                correctIndex: 0,
                explanation: 'Correct! Object-level access control requires verifying ownership or authorization permissions for every requested object.'
            },
            {
                question: 'Why are predictable sequential IDs (1, 2, 3...) particularly dangerous in IDOR vulnerabilities?',
                options: [
                    'Attackers can easily enumerate and scrape every user or document record in the system using automated scripts',
                    'Sequential IDs crash relational databases',
                    'Sequential IDs violate HTTP/1.1 specifications'
                ],
                correctIndex: 0,
                explanation: 'Correct! Sequential identifiers make it trivial for attackers to iterate and exfiltrate all tenant records across the entire database.'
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
        backendFile: 'blog_service.py',
        bullets: [
            'User accounts use globally unique identifiers (GUIDs), e.g. <code>/my-account?id=8f29e194-a312-4211-9a73-98214bb31f90</code>.',
            'Although Carlos\'s GUID cannot be guessed, it is leaked publicly in the blog author profile link on blog posts written by Carlos.',
            'Extracting Carlos\'s GUID from the blog post allows an attacker to load <code>/my-account?id={carlos-guid}</code> and exfiltrate his API key.'
        ],
        hint: 'Find a blog post written by carlos. Inspect the author link to find his GUID, then load /my-account?id={carlos-guid}.',
        probes: [
            { label: 'View Blog Posts by Carlos', value: '/blogs?author=carlos' },
            { label: '⚡ id=8f29e194-a312-4211-9a73-98214bb31f90', value: '8f29e194-a312-4211-9a73-98214bb31f90', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '@app.route("/blogs")', active: true },
            { num: 2, code: 'def list_blogs():', active: true },
            { num: 3, code: '    # Leaks author GUID: <a href="/blogs?author_id={{ post.author_guid }}">{{ post.author }}</a>', active: false, comment: true },
            { num: 4, code: '    return render_template("blogs.html", posts=db.get_posts())', active: true },
            { num: 5, code: '', active: false },
            { num: 6, code: '@app.route("/my-account")', active: true },
            { num: 7, code: 'def account():', active: true },
            { num: 8, code: '    guid = request.args.get("id") # Flaw: Trusts GUID parameter without ownership check', active: true },
            { num: 9, code: '    return render_template("account.html", user=db.find_by_guid(guid))', active: true }
        ],
        simulate: (rawInput) => {
            const isCarlosGuid = /8f29e194-a312-4211-9a73-98214bb31f90/i.test(rawInput);
            const isBlog = /blogs/i.test(rawInput);

            if (isCarlosGuid) {
                return {
                    steps: [
                        { label: '1. Carlos GUID', value: '8f29e194-a312-4211-9a73-98214bb31f90', highlight: true },
                        { label: '2. Ownership Check', value: 'Skipped! Server assumed GUID unguessability is security', status: 'bypassed' },
                        { label: '3. DB Lookup', value: 'db.find_by_guid(carlos_guid) returned Carlos profile', highlight: true },
                        { label: '4. Exfiltrated API Key', value: '9a721c04-d892-4f11-8891-20941bc49012', isTarget: true }
                    ],
                    filterSummary: 'GUID IDOR SUCCESSFUL',
                    joinedPath: '/my-account?id=' + rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\n\n<div class="profile">\n  <h2>User Profile: carlos</h2>\n  <p>Account GUID: 8f29e194-a312-4211-9a73-98214bb31f90</p>\n  <p>API Key: <code class="text-emerald-400 font-bold">9a721c04-d892-4f11-8891-20941bc49012</code></p>\n</div>',
                    activeLines: [6, 7, 8, 9],
                    blocked: false
                };
            }

            if (isBlog) {
                return {
                    steps: [
                        { label: '1. Request', value: 'GET /blogs' },
                        { label: '2. Post Author', value: 'Post: "Top 10 Security Tips" by carlos' },
                        { label: '3. Leaked GUID', value: 'author_id="8f29e194-a312-4211-9a73-98214bb31f90"', highlight: true }
                    ],
                    filterSummary: 'AUTHOR GUID LEAKED',
                    joinedPath: '/blogs',
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\n\n<article>\n  <h3>Web Security Tips</h3>\n  <p>By <a href="/blogs?author=carlos" data-author-guid="8f29e194-a312-4211-9a73-98214bb31f90">carlos</a></p>\n</article>',
                    activeLines: [1, 2, 4],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Injected Param', value: rawInput },
                    { label: '2. DB Query', value: 'No profile found for GUID' }
                ],
                filterSummary: 'GUID NOT FOUND',
                joinedPath: '/my-account?id=' + rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 404 Not Found\n\nNo user account matches GUID: ' + rawInput,
                activeLines: [6, 7, 8],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why does using unguessable identifiers (UUIDs/GUIDs) fail to solve IDOR vulnerabilities?',
                options: [
                    'Because GUIDs are often leaked in other public features (comments, blog posts, messages, URLs), and access control must still be verified server-side',
                    'Because GUIDs can be calculated in 5 seconds by any computer',
                    'Because UUIDs are forbidden by RFC standards'
                ],
                correctIndex: 0,
                explanation: 'Correct! Unguessable IDs raise the bar against blind guessing, but if IDs are exposed elsewhere in the application, unauthorized access is still possible without server-side permission checks.'
            },
            {
                question: 'What is the difference between "Identification" and "Authorization"?',
                options: [
                    'Identification refers to naming a resource (e.g. by GUID); Authorization determines whether the requesting user is permitted to access it',
                    'Identification is done in CSS; Authorization is done in HTML',
                    'There is no difference'
                ],
                correctIndex: 0,
                explanation: 'Correct! Knowing what an object is called (identification) does not grant permission to view it (authorization).'
            },
            {
                question: 'Where do applications frequently leak internal GUIDs of other users?',
                options: [
                    'Public author links, API responses, chat rooms, review cards, or HTTP Referer headers',
                    'In the server power supply',
                    'In the DNS root zone'
                ],
                correctIndex: 0,
                explanation: 'Correct! Any collaborative or public feature where users interact with each other routinely exposes user identifiers.'
            },
            {
                question: 'What should the backend verify before returning data for /my-account?id={guid}?',
                options: [
                    'It must verify that the session user\'s internal ID matches the target GUID',
                    'It must verify that the GUID contains only lowercase letters',
                    'It must verify that the user is running Windows'
                ],
                correctIndex: 0,
                explanation: 'Correct! Proper authorization requires checking that the requesting session owns the resource, regardless of what ID was requested.'
            },
            {
                question: 'True or False: Relying solely on UUIDs for access control without permission checks is another variation of Security Through Obscurity.',
                options: [
                    'True: Hiding an ID behind randomness does not replace authorization checks',
                    'False: UUIDs guarantee 100% cryptographic authorization'
                ],
                correctIndex: 0,
                explanation: 'Correct! Obscuring direct object references is not an authorization control.'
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
        backendFile: 'redirect_handler.php',
        bullets: [
            'Requesting <code>/my-account?id=carlos</code> causes the server to issue an HTTP <code>302 Found</code> redirecting back to <code>/login</code>.',
            'However, the developer forgot to call <code>exit()</code> or <code>die()</code> after setting the redirect header, so the script continues executing and renders Carlos\'s full HTML profile in the body!',
            'Browsers automatically follow 302 redirects, hiding the page, but inspecting the raw HTTP response in Burp Suite reveals Carlos\'s API key.'
        ],
        hint: 'Intercept the response for GET /my-account?id=carlos. Inspect the HTTP 302 response body before the browser redirects to /login.',
        probes: [
            { label: 'Browser View (Auto-Redirects to /login)', value: 'carlos' },
            { label: '⚡ Raw HTTP 302 Response Body', value: 'carlos [INSPECT 302 BODY]', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: 'if ($_SESSION["user"] !== $_GET["id"]) {', active: true },
            { num: 3, code: '    header("Location: /login");', active: true },
            { num: 4, code: '    // Flaw: Missing exit()! PHP continues rendering sensitive content below!', active: false, comment: true },
            { num: 5, code: '}', active: true },
            { num: 6, code: '$profile = getProfile($_GET["id"]);', active: true },
            { num: 7, code: 'echo "<h2>API Key: " . $profile["api_key"] . "</h2>";', active: true }
        ],
        simulate: (rawInput) => {
            const isCarlos = /carlos/i.test(rawInput);
            const isInspectBody = /INSPECT|302|BURP|RAW/i.test(rawInput);

            if (isCarlos && isInspectBody) {
                return {
                    steps: [
                        { label: '1. Request', value: 'GET /my-account?id=carlos', highlight: true },
                        { label: '2. Header Check', value: 'Session mismatch -> header("Location: /login")', highlight: true },
                        { label: '3. Execution Leak', value: 'PHP execution continued! Rendered profile into body', status: 'bypassed' },
                        { label: '4. Raw 302 Body Exfiltration', value: 'Carlos API key revealed in 302 response payload', isTarget: true }
                    ],
                    filterSummary: '302 BODY LEAK EXFILTRATED',
                    joinedPath: '/my-account?id=' + rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 302 Found\nLocation: /login\nContent-Type: text/html; charset=UTF-8\nContent-Length: 412\n\n<!-- VULNERABILITY: Execution continued after Location header! -->\n<div class="profile">\n  <h1>User Account: carlos</h1>\n  <p>Role: User</p>\n  <p>API Key: <strong class="text-emerald-400">8d9241b2-c019-4912-9281-a39201bd4912</strong></p>\n</div>',
                    activeLines: [1, 2, 3, 6, 7],
                    blocked: false
                };
            }

            if (isCarlos) {
                return {
                    steps: [
                        { label: '1. Browser Request', value: 'GET /my-account?id=carlos' },
                        { label: '2. Response Received', value: '302 Found (Location: /login)' },
                        { label: '3. Browser Behavior', value: 'Browser automatically followed redirect to /login' },
                        { label: '4. User Perspective', value: 'Redirected to login page (Inspect response in proxy to solve)' }
                    ],
                    filterSummary: 'BROWSER REDIRECTED TO LOGIN',
                    joinedPath: '/my-account?id=carlos',
                    canonicalPath: null,
                    output: 'HTTP/1.1 302 Found\nLocation: /login\n\n[Browser followed redirect to http://target/login - Send request in proxy to view raw response body!]',
                    activeLines: [1, 2, 3],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Request', value: rawInput },
                    { label: '2. Status', value: '200 OK (Standard profile)' }
                ],
                filterSummary: 'NORMAL REQUEST',
                joinedPath: '/my-account?id=' + rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 200 OK\n\n<h1>Your Profile</h1>',
                activeLines: [1, 6, 7],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why does setting header("Location: /login") in PHP fail to stop execution if exit() or die() is omitted?',
                options: [
                    'Because header() merely appends an HTTP header to the response buffer; PHP continues executing the rest of the script until completion',
                    'Because PHP requires a license to stop scripts',
                    'Because HTTP 302 automatically deletes server files'
                ],
                correctIndex: 0,
                explanation: 'Correct! header("Location: ...") only sets an HTTP response header. Without exit(), PHP continues executing subsequent code and writing sensitive data into the response body.'
            },
            {
                question: 'Why do everyday browser users miss data leaked in HTTP 302 responses?',
                options: [
                    'Web browsers automatically follow 302 redirect headers and render the destination page (/login) instead of displaying the 302 body',
                    'Browsers encrypt 302 responses',
                    '302 responses are deleted by the operating system'
                ],
                correctIndex: 0,
                explanation: 'Correct! Standard web browsers automatically follow 3xx redirects without displaying the intermediate response body to the user.'
            },
            {
                question: 'How do security testers capture and inspect HTTP 302 response bodies?',
                options: [
                    'Using an intercepting proxy (like Burp Suite HTTP history / Repeater) or curl -i to view raw headers and bodies',
                    'By taking a screenshot of the monitor',
                    'By zooming in on the browser window'
                ],
                correctIndex: 0,
                explanation: 'Correct! Intercepting proxies record all HTTP traffic, allowing testers to view raw headers and bodies before redirect handling.'
            },
            {
                question: 'What is the correct PHP coding pattern when redirecting unauthorized users?',
                options: [
                    'header("Location: /login"); exit();',
                    'header("Location: /login"); // do nothing',
                    'echo "redirecting";'
                ],
                correctIndex: 0,
                explanation: 'Correct! Always call exit() or die() immediately after a Location header redirect to terminate script execution.'
            },
            {
                question: 'In Node.js Express, which method safely sends a redirect and stops further middleware execution?',
                options: [
                    'return res.redirect("/login");',
                    'res.setHeader("Location", "/login"); (without returning)',
                    'console.log("redirect")'
                ],
                correctIndex: 0,
                explanation: 'Correct! Returning res.redirect() stops subsequent code execution in the handler.'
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
        backendFile: 'account_settings.php',
        bullets: [
            'The account settings page allows users to update their profile and pre-fills an input form with their current password.',
            'Accessing <code>/my-account?id=administrator</code> loads the administrator profile and populates the hidden password field: <code>&lt;input type="password" value="s3cr3t"&gt;</code>.',
            'Inspecting the HTML source discloses the administrator\'s cleartext password, allowing you to log in as administrator and delete Carlos.'
        ],
        hint: 'Set ?id=administrator. Inspect the page DOM or page source to read the value attribute of the password input field.',
        probes: [
            { label: 'id=wiener', value: 'wiener' },
            { label: '⚡ id=administrator', value: 'administrator', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '$user = getUser($_GET["id"]); // Flaw: Direct lookup without session auth', active: true },
            { num: 2, code: '?>', active: true },
            { num: 3, code: '<form action="/my-account/update" method="POST">', active: true },
            { num: 4, code: '  <input type="text" name="username" value="<?=$user["username"]?>">', active: true },
            { num: 5, code: '  <!-- Flaw: Exposing raw password in client DOM value attribute! -->', active: false, comment: true },
            { num: 6, code: '  <input type="password" name="password" value="<?=$user["password"]?>">', active: true },
            { num: 7, code: '</form>', active: true }
        ],
        simulate: (rawInput) => {
            const isAdmin = /administrator/i.test(rawInput);

            if (isAdmin) {
                return {
                    steps: [
                        { label: '1. Injected Param', value: 'id=administrator', highlight: true },
                        { label: '2. Authorization Check', value: 'Missing session verification', status: 'bypassed' },
                        { label: '3. DB Fetch', value: 'Loaded administrator profile record', highlight: true },
                        { label: '4. Disclosed Admin Password', value: 'h4ck3r_p4ss_9912 (Extracted from DOM input value)', isTarget: true }
                    ],
                    filterSummary: 'ADMIN PASSWORD DISCLOSED',
                    joinedPath: '/my-account?id=administrator',
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/html\n\n<form action="/my-account/update">\n  <label>Username</label>\n  <input type="text" name="username" value="administrator">\n  <label>Password</label>\n  <input type="password" name="password" value="h4ck3r_p4ss_9912">\n</form>\n\n<p class="text-emerald-400">Password Disclosed! Log in as administrator to delete carlos and solve lab.</p>',
                    activeLines: [1, 3, 4, 6, 7],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Param', value: rawInput },
                    { label: '2. Profile', value: 'User profile loaded' }
                ],
                filterSummary: 'OWN PROFILE',
                joinedPath: '/my-account?id=' + rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 200 OK\n\n<input type="password" value="peter">',
                activeLines: [1, 3, 4, 6, 7],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why is pre-populating password input fields with existing passwords (value="...") an insecure practice?',
                options: [
                    'Because anyone who views the page (via IDOR, shoulder surfing, or XSS) can read the cleartext password directly from the DOM markup',
                    'Because HTML5 forbids the value attribute on password fields',
                    'Because passwords cannot be rendered in HTML'
                ],
                correctIndex: 0,
                explanation: 'Correct! Browsers display bullets on the screen, but the raw password remains in plaintext in the DOM value attribute where any script or inspector can read it.'
            },
            {
                question: 'What is the industry best practice for user password management forms?',
                options: [
                    'Leave password fields blank; require users to enter their current password and new password to perform changes',
                    'Print the password in an encrypted cookie',
                    'Display the password in an alert box'
                ],
                correctIndex: 0,
                explanation: 'Correct! Passwords should never be echoed back to the client; password change forms should always be blank.'
            },
            {
                question: 'How should passwords be stored in databases to prevent disclosure even if a database record is breached?',
                options: [
                    'Cryptographically salted and hashed using adaptive algorithms like bcrypt, Argon2, or PBKDF2',
                    'Reversed plaintext strings',
                    'Base64 encoding'
                ],
                correctIndex: 0,
                explanation: 'Correct! Modern slow hashing algorithms with unique per-user salts ensure passwords cannot be reversed.'
            },
            {
                question: 'If an attacker discovers an administrator\'s cleartext password via IDOR, what is their next step to solve the lab?',
                options: [
                    'Log in as administrator using the disclosed password and delete carlos from the admin panel',
                    'Shut down the web server',
                    'Email PortSwigger support'
                ],
                correctIndex: 0,
                explanation: 'Correct! Using the harvested administrator credentials allows logging in legitimately to execute administrative operations.'
            },
            {
                question: 'Why does an <input type="password"> field fail to protect the password string from the client who received the HTML?',
                options: [
                    'The type="password" attribute only masks characters visually on screen; the underlying HTML source code contains the raw plaintext value',
                    'type="password" is only supported in Safari',
                    'type="password" converts text into numbers'
                ],
                correctIndex: 0,
                explanation: 'Correct! Visual masking in the browser UI does not provide confidentiality against someone inspecting the HTML.'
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
        backendFile: 'chat_storage.js',
        bullets: [
            'Live chat transcripts are saved on the filesystem as sequential static text files: <code>/download-transcript/2.txt</code>.',
            'Because the filenames are sequential integers and lack authorization checks, any user can download previous chats by decrementing the filename to <code>1.txt</code>.',
            'Inspecting <code>/download-transcript/1.txt</code> discloses Carlos\'s password, allowing you to log in and delete his account.'
        ],
        hint: 'Use the live chat feature and click "View transcript". Observe the URL format (/download-transcript/2.txt), change 2.txt to 1.txt, and read Carlos\'s password.',
        probes: [
            { label: 'Download Current Chat: 2.txt', value: '2.txt' },
            { label: '⚡ Download Previous Chat: 1.txt', value: '1.txt', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: 'app.get("/download-transcript/:file", (req, res) => {', active: true },
            { num: 2, code: '  const filename = req.params.file;', active: true },
            { num: 3, code: '  // Flaw: Direct file download without checking if session user owns this chat session!', active: false, comment: true },
            { num: 4, code: '  const filePath = path.join("/var/log/transcripts", filename);', active: true },
            { num: 5, code: '  return res.download(filePath);', active: true },
            { num: 6, code: '});', active: true }
        ],
        simulate: (rawInput) => {
            const isOneTxt = /1\.txt/i.test(rawInput);
            const isTwoTxt = /2\.txt/i.test(rawInput);

            if (isOneTxt) {
                return {
                    steps: [
                        { label: '1. Injected Filename', value: '1.txt', highlight: true },
                        { label: '2. Direct Object Reference', value: '/var/log/transcripts/1.txt', highlight: true },
                        { label: '3. Ownership Verification', value: 'NONE: Any user can download any transcript', status: 'bypassed' },
                        { label: '4. Disclosed Secret', value: 'Carlos password: "s3cr3t_p@ss_carlos"', isTarget: true }
                    ],
                    filterSummary: 'IDOR CHAT TRANSCRIPT EXFILTRATED',
                    joinedPath: '/download-transcript/1.txt',
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\n[Chat Transcript #1 - User: carlos]\nCarlos: Hi, I forgot my password.\nAgent: Hello Carlos. I have reset your temporary password to: s3cr3t_p@ss_carlos\nCarlos: Thank you!',
                    activeLines: [1, 2, 4, 5, 6],
                    blocked: false
                };
            }

            if (isTwoTxt) {
                return {
                    steps: [
                        { label: '1. Filename', value: '2.txt' },
                        { label: '2. Path', value: '/var/log/transcripts/2.txt' },
                        { label: '3. Status', value: 'Current user chat transcript' }
                    ],
                    filterSummary: 'OWN TRANSCRIPT',
                    joinedPath: '/download-transcript/2.txt',
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\n[Chat Transcript #2 - User: wiener]\nWiener: Where is my order #4128?\nAgent: Checking for you now.',
                    activeLines: [1, 2, 4, 5, 6],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Filename', value: rawInput },
                    { label: '2. Status', value: '404 File Not Found' }
                ],
                filterSummary: 'FILE NOT FOUND',
                joinedPath: '/download-transcript/' + rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 404 Not Found\n\nTranscript file not found: ' + rawInput,
                activeLines: [1, 2],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'Why are static file downloads like /download-transcript/2.txt vulnerable to IDOR?',
                options: [
                    'Because the server accepts a filename parameter directly and streams the file without verifying that the requesting user owns that chat session',
                    'Because text files cannot be protected by firewalls',
                    'Because the file extension .txt automatically bypasses encryption'
                ],
                correctIndex: 0,
                explanation: 'Correct! Streaming files based on user-supplied names or IDs without ownership validation is a classic file-based IDOR vulnerability.'
            },
            {
                question: 'How should applications securely manage user-generated file downloads (e.g. invoices, chat logs)?',
                options: [
                    'Map files to user accounts in a database, check session permissions before streaming, or generate short-lived signed URLs',
                    'Store all customer files in a public FTP server',
                    'Base64-encode the file contents'
                ],
                correctIndex: 0,
                explanation: 'Correct! Files must be gated by database ownership checks or temporary signed access tokens.'
            },
            {
                question: 'What information disclosed in transcript 1.txt allows solving the lab?',
                options: [
                    'Carlos\'s temporary password provided by the customer support agent',
                    'The server IP address',
                    'The database version'
                ],
                correctIndex: 0,
                explanation: 'Correct! The chat log reveals Carlos\'s password in plaintext, enabling direct account takeover.'
            },
            {
                question: 'What term describes an attacker incrementing or decrementing numbers in URLs to find other records?',
                options: [
                    'Identifier Enumeration',
                    'DNS Spoofing',
                    'Buffer Overflow'
                ],
                correctIndex: 0,
                explanation: 'Correct! Sequentially cycling through IDs to harvest unauthorized records is known as Identifier Enumeration.'
            },
            {
                question: 'Which of the following would NOT mitigate this IDOR vulnerability?',
                options: [
                    'Renaming 1.txt to 1.pdf without changing access control logic',
                    'Checking that the requesting session ID matches the user who initiated the chat',
                    'Restricting file access using server-side session checks'
                ],
                correctIndex: 0,
                explanation: 'Correct! Changing file extensions does nothing to prevent unauthorized access if server-side permission checks are still absent.'
            }
        ]
    },

    {
        id: 'lab-12',
        number: '12',
        level: 'PRACTITIONER',
        title: 'Multi-step process with no access control on one step',
        wsaUrl: 'https://portswigger.net/web-security/access-control/lab-multi-step-process-with-no-access-control-on-one-step',
        httpMethod: 'POST',
        endpointPrefix: '/admin-roles',
        filterBadge: 'STEP BYPASS',
        backendFile: 'role_workflow.php',
        bullets: [
            'Promoting a user is a two-step administrative workflow: Step 1 initiates promotion (<code>action=upgrade</code>), and Step 2 confirms it (<code>action=upgrade&confirmed=true</code>).',
            'Step 1 strictly checks if the user is an administrator, but Step 2 assumes that reaching the confirmation step implies Step 1 already passed!',
            'A low-privilege user (wiener) sending the Step 2 request directly promotes themselves to administrator without ever passing Step 1.'
        ],
        hint: 'Skip Step 1. Send the confirmation POST request directly with parameters username=wiener&action=upgrade&confirmed=true.',
        probes: [
            { label: 'Step 1: action=upgrade (Blocked)', value: 'username=wiener&action=upgrade' },
            { label: '⚡ Step 2: action=upgrade&confirmed=true', value: 'username=wiener&action=upgrade&confirmed=true', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: 'if ($_POST["action"] === "upgrade" && !isset($_POST["confirmed"])) {', active: true },
            { num: 3, code: '    // Step 1: Enforces admin check', active: false, comment: true },
            { num: 4, code: '    if (!$_SESSION["is_admin"]) { http_response_code(401); die("Admin required"); }', active: true },
            { num: 5, code: '    renderConfirmationForm();', active: true },
            { num: 6, code: '} else if ($_POST["action"] === "upgrade" && $_POST["confirmed"] === "true") {', active: true },
            { num: 7, code: '    // Step 2: Flaw! Assumes Step 1 was passed, forgets to check $_SESSION["is_admin"]!', active: false, comment: true },
            { num: 8, code: '    promoteUser($_POST["username"]); echo "User promoted to admin!";', active: true },
            { num: 9, code: '}', active: true }
        ],
        simulate: (rawInput) => {
            const isConfirmed = /confirmed\s*=\s*true/i.test(rawInput);
            const isUpgrade = /action\s*=\s*upgrade/i.test(rawInput);

            if (isConfirmed && isUpgrade) {
                return {
                    steps: [
                        { label: '1. Injected Request', value: rawInput, highlight: true },
                        { label: '2. Workflow Branch', value: 'Matched Step 2 (confirmed=true)', highlight: true },
                        { label: '3. Role Verification', value: 'FLAW: Missing! Step 2 assumed Step 1 checked role', status: 'bypassed' },
                        { label: '4. Action Execution', value: 'Wiener promoted to administrator! Lab Solved.', isTarget: true }
                    ],
                    filterSummary: 'STEP 2 AUTHORIZATION BYPASSED',
                    joinedPath: '/admin-roles',
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\n\n<h1>Role Upgraded</h1>\n<p class="text-emerald-400">User wiener has been promoted to administrator! Lab Solved.</p>',
                    activeLines: [1, 6, 8, 9],
                    blocked: false
                };
            }

            if (isUpgrade) {
                return {
                    steps: [
                        { label: '1. Workflow Branch', value: 'Step 1 (unconfirmed upgrade)' },
                        { label: '2. Role Verification', value: '$_SESSION["is_admin"] === false', status: 'blocked' },
                        { label: '3. Status', value: '401 Unauthorized' }
                    ],
                    filterSummary: 'STEP 1 BLOCKED',
                    joinedPath: '/admin-roles',
                    canonicalPath: null,
                    output: 'HTTP/1.1 401 Unauthorized\n\nAdmin privileges required to initiate role changes.',
                    activeLines: [1, 2, 4],
                    blocked: true,
                    statusCode: '401 Unauthorized',
                    blockReason: 'Step 1 enforced admin check. Try bypassing directly to Step 2.'
                };
            }

            return {
                steps: [
                    { label: '1. Request', value: rawInput },
                    { label: '2. Status', value: '200 OK' }
                ],
                filterSummary: 'NORMAL REQUEST',
                joinedPath: '/admin-roles',
                canonicalPath: null,
                output: 'HTTP/1.1 200 OK\n\nSelect action.',
                activeLines: [1],
                blocked: false
            };
        },
        quizPool: [
            {
                question: 'What dangerous architectural assumption causes vulnerabilities in multi-step workflows?',
                options: [
                    'Assuming that because a user submitted a final confirmation step, they must have already passed authorization checks on earlier steps',
                    'Using cookies instead of query parameters',
                    'Rendering confirmation pages with HTML tables'
                ],
                correctIndex: 0,
                explanation: 'Correct! HTTP is stateless. If step 2 does not re-verify authorization, an attacker can bypass step 1 entirely and call step 2 directly.'
            },
            {
                question: 'How should multi-step processes (like money transfers or role changes) be secured?',
                options: [
                    'Enforce full authorization checks on every single step of the workflow, or store intermediate workflow state in a secure server-side session',
                    'Hide step 2 using CSS',
                    'Require users to complete steps within 5 seconds'
                ],
                correctIndex: 0,
                explanation: 'Correct! Every step in a multi-step pipeline must validate that the user is authorized to perform the action.'
            },
            {
                question: 'Which tool allows security testers to skip intermediary workflow steps and submit subsequent endpoints directly?',
                options: [
                    'Burp Suite Repeater',
                    'Windows Task Manager',
                    'Visual Studio Code'
                ],
                correctIndex: 0,
                explanation: 'Correct! Burp Repeater allows sending custom HTTP requests directly to any endpoint without going through browser UI forms.'
            },
            {
                question: 'What is another example of a multi-step access control flaw?',
                options: [
                    'Checkout order verification where payment confirmation can be posted directly without completing the credit card charge step',
                    'Refreshing a webpage twice',
                    'Closing a browser tab'
                ],
                correctIndex: 0,
                explanation: 'Correct! Skipping payment or approval stages in checkout or transfer flows is a critical business logic and access control vulnerability.'
            },
            {
                question: 'Why does JavaScript form validation fail to prevent multi-step workflow bypasses?',
                options: [
                    'Because client-side validation can be disabled or completely bypassed by sending HTTP requests directly to the server',
                    'Because JavaScript cannot validate form inputs',
                    'Because browsers do not execute JavaScript on POST requests'
                ],
                correctIndex: 0,
                explanation: 'Correct! Client validation is purely for user experience; the server must validate all states and permissions.'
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
        backendFile: 'referer_guard.php',
        bullets: [
            'The application enforces access controls by checking the HTTP <code>Referer</code> header: <code>if (strpos($_SERVER["HTTP_REFERER"], "/admin") !== false) allow()</code>.',
            'Because the <code>Referer</code> header is sent by the client, an attacker can spoof it on any request.',
            'Supplying <code>Referer: https://YOUR-LAB-ID.web-security-academy.net/admin</code> allows an ordinary user to invoke <code>/admin-roles?username=carlos&action=delete</code>.'
        ],
        hint: 'Capture the GET /admin-roles request in Burp. Add or replace the Referer header with the URL of the /admin page to bypass the filter and delete carlos.',
        probes: [
            { label: 'GET /admin-roles?action=delete (No Referer - 401)', value: '/admin-roles?username=carlos&action=delete' },
            { label: '⚡ GET /admin-roles with Referer: /admin', value: '/admin-roles?username=carlos&action=delete ; Referer: https://academy.net/admin', isExploit: true }
        ],
        codeLines: [
            { num: 1, code: '<?php', active: true },
            { num: 2, code: '$referer = $_SERVER["HTTP_REFERER"] ?? "";', active: true },
            { num: 3, code: '// Flaw: Trusting client-controlled Referer header as authorization proof!', active: false, comment: true },
            { num: 4, code: 'if (strpos($referer, "/admin") === false) {', active: true },
            { num: 5, code: '    http_response_code(401); die("Unauthorized: Referer must be /admin");', active: true },
            { num: 6, code: '}', active: true },
            { num: 7, code: 'deleteUser($_GET["username"]); echo "User deleted";', active: true }
        ],
        simulate: (rawInput) => {
            const hasAdminReferer = /Referer:.*\/admin/i.test(rawInput);
            const isDeleteCarlos = /username=carlos.*action=delete|action=delete.*username=carlos/i.test(rawInput);

            if (hasAdminReferer && isDeleteCarlos) {
                return {
                    steps: [
                        { label: '1. Injected Header', value: 'Referer: https://academy.net/admin', highlight: true },
                        { label: '2. Server Check', value: 'strpos(referer, "/admin") !== false (Passed)', status: 'bypassed' },
                        { label: '3. Role Verification', value: 'None! Assumed Referer proves admin authorization', highlight: true },
                        { label: '4. Action Result', value: 'Carlos deleted successfully! Lab Solved.', isTarget: true }
                    ],
                    filterSummary: 'REFERER HEADER SPOOFED',
                    joinedPath: rawInput,
                    canonicalPath: '/etc/passwd',
                    isTarget: true,
                    output: 'HTTP/1.1 200 OK\n\n<h1>Admin Action Completed</h1>\n<p class="text-emerald-400">User carlos has been deleted! Lab Solved.</p>',
                    activeLines: [1, 2, 4, 7],
                    blocked: false
                };
            }

            if (hasAdminReferer) {
                return {
                    steps: [
                        { label: '1. Injected Header', value: 'Referer: /admin', highlight: true },
                        { label: '2. Server Check', value: 'Referer header check passed', status: 'bypassed' },
                        { label: '3. Status', value: '200 OK (Supply delete params)' }
                    ],
                    filterSummary: 'REFERER ACCEPTED',
                    joinedPath: rawInput,
                    canonicalPath: null,
                    output: 'HTTP/1.1 200 OK\n\nAdmin endpoint unlocked. Supply username and action.',
                    activeLines: [1, 2, 4, 7],
                    blocked: false
                };
            }

            return {
                steps: [
                    { label: '1. Request', value: rawInput },
                    { label: '2. Referer Check', value: 'strpos(referer, "/admin") === false', status: 'blocked' },
                    { label: '3. Decision', value: '401 Unauthorized' }
                ],
                filterSummary: 'MISSING ADMIN REFERER',
                joinedPath: rawInput,
                canonicalPath: null,
                output: 'HTTP/1.1 401 Unauthorized\nContent-Type: text/plain\n\nUnauthorized: Referer header must originate from /admin.',
                activeLines: [1, 2, 4, 5],
                blocked: true,
                statusCode: '401 Unauthorized',
                blockReason: 'Server requires Referer header containing /admin.'
            };
        },
        quizPool: [
            {
                question: 'Why is using the HTTP Referer header to enforce access control an insecure practice?',
                options: [
                    'Because the Referer header is generated by the client and can be freely modified, spoofed, or stripped using any HTTP proxy or script',
                    'Because the Referer header can only be read on Mondays',
                    'Because modern browsers automatically delete the Referer header'
                ],
                correctIndex: 0,
                explanation: 'Correct! The client controls all request headers. An attacker can set any Referer header value they wish in tools like Burp Suite or curl.'
            },
            {
                question: 'What is the legitimate purpose of the HTTP Referer header?',
                options: [
                    'Analytics and logging (identifying the address of the webpage that linked to the requested resource)',
                    'Cryptographic identity verification',
                    'Database query caching'
                ],
                correctIndex: 0,
                explanation: 'Correct! Referer is an informational header for analytics and server logs, never an authentication or authorization mechanism.'
            },
            {
                question: 'Can the Referer header be relied upon as the sole defense against Cross-Site Request Forgery (CSRF)?',
                options: [
                    'No, because attackers can strip the Referer header using Referrer-Policy, or exploit open redirects to spoof trusted origins',
                    'Yes, Referer is an unbreakable CSRF defense'
                ],
                correctIndex: 0,
                explanation: 'Correct! Referrer headers can be omitted or manipulated; robust anti-CSRF defenses require unpredictable, cryptographically random CSRF tokens.'
            },
            {
                question: 'How should the server properly restrict administrative actions like /admin-roles?action=delete?',
                options: [
                    'Verify the authenticated user\'s role stored in the server session, completely ignoring the Referer header',
                    'Check the User-Agent header instead',
                    'Convert the Referer header to uppercase'
                ],
                correctIndex: 0,
                explanation: 'Correct! Authorization must be validated against the authenticated session role, never unverified client headers.'
            },
            {
                question: 'Why do browsers sometimes omit the Referer header automatically during normal navigation?',
                options: [
                    'When navigating from an HTTPS site to an HTTP site, or when restricted by the site\'s Referrer-Policy (e.g. no-referrer)',
                    'When the user opens more than 3 tabs',
                    'When the page has too many images'
                ],
                correctIndex: 0,
                explanation: 'Correct! Browser privacy policies and HTTPS downgrade protections frequently suppress the Referer header.'
            }
        ]
    }
];
