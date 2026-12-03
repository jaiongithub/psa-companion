/**
 * Authentication Vulnerabilities Module Configuration
 * 14 progressive labs aligned in exact PortSwigger Web Security Academy order
 * (2 Apprentice, 10 Practitioner, 2 Expert), told as a continuous 14-beat
 * "Bean Counter Cafe" chronicle with Attempt Runner (10-item lists) & Request Editor.
 */
import {
    CANDIDATE_USERNAMES,
    CANDIDATE_PASSWORDS,
    CANDIDATE_MFA_CODES,
    md5Hex,
    toBase64,
    fromBase64,
    makeStayLoggedInCookie,
    buildAuthResult,
    parseAuthInput,
    evaluateAttemptBatch
} from '../../engines/auth-engine.js?v=20261204a';
import {
    authLab1DiffRespScene,
    authLab2SimpleBypassScene,
    authLab3ResetLogicScene,
    authLab4SubtleDiffScene,
    authLab5TimingXffScene,
    authLab6IpResetScene,
    authLab7AccountLockScene,
    authLab8MultiCredJsonScene,
    authLab9Broken2faScene,
    authLab10OfflineCrackScene,
    authLab11ResetPoisonScene,
    authLab12StayCookieBruteScene,
    authLab13Brute2faCycleScene,
    authLab14ChangePwBruteScene
} from '../../../assets/motion-graphics/auth-cockpit-scenes.js?v=20261206g';
import {
    TwoStepPhoneSim,
    ResetInboxSim,
    XffHeaderPreviewSim,
    LockoutBrowserSim,
    Base64VsHashSim,
    ValidationOrderSim,
    StoreLoginEnumerationWorkbench,
    TwoFactorStoreWorkbench,
    RecoveryAndCookieWorkbench,
    ChangePasswordOracleWorkbench
} from './auth-sims.js?v=20261206g';

export const moduleMetadata = {
    slug: 'authentication',
    name: 'Authentication Vulnerabilities',
    tagline: 'Username enumeration, broken brute-force guards, 2FA flaws, persistent cookies & reset poisoning',
    category: 'Server-Side Vulnerabilities',
    difficulty: 'EXPERT',
    labCount: 14,
    wsaTopicUrl: 'https://portswigger.net/web-security/authentication',
    celebrationStatLabel: 'Authentication Labs Mastered',
    celebrationSummary: 'You solved every login, lockout, 2FA, stay-logged-in cookie, and password reset flaw across Bean Counter Cafe—including both Expert challenges!',
    commonMission: {
        title: 'Common Mission Objective',
        badge: 'ALL 14 LABS',
        description: 'Bypass flawed login, lockout, 2FA, cookie, or recovery logic at Bean Counter Cafe to access:',
        targetPath: 'carlos / bypass',
        targetLabel: 'AUTHENTICATION BYPASS'
    }
};

export const fundamentals = {
    title: 'How Cafe Sign-In Flows Work',
    subtitle: 'Three core ideas before you enter the labs',
    pillars: [
        {
            number: '01',
            title: 'Every Reply Carries Signals',
            color: 'text-sky-400',
            description: 'Small differences in error wording, response size (bytes), or processing milliseconds can quietly leak whether an account exists before password checking finishes.'
        },
        {
            number: '02',
            title: 'Client Headers & Cookies Can Be Edited',
            color: 'text-emerald-400',
            description: 'Anything arriving from the browser—such as <code>X-Forwarded-For</code>, <code>X-Forwarded-Host</code>, <code>verify</code>, or <code>stay-logged-in</code>—must never be trusted without server verification.'
        },
        {
            number: '03',
            title: 'Guards Fail When Steps Disconnect',
            color: 'text-amber-400',
            description: 'Lockout counters, multi-factor steps, and password-reset tokens all break when one endpoint checks state differently from another.'
        }
    ]
};

// Shuffled per-session credentials so each page refresh assigns a fresh active customer target
const LAB1_USERS = ['carlos', 'alice', 'marcus', 'elena', 'daniel'];
const LAB1_PASSWORDS = ['espresso', 'cortado', 'macchiato', 'latte123', 'roaster', 'caffeine'];
const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];
const lab1ActiveUser = pickRandom(LAB1_USERS);
const lab1ActivePass = pickRandom(LAB1_PASSWORDS);
const lab4ActiveUser = pickRandom(LAB1_USERS);
const lab5ActiveUser = pickRandom(LAB1_USERS);
const lab7ActiveUser = pickRandom(LAB1_USERS);

// Shared lab passwords & constants from our 10-item candidate lists
const LAB_SECRETS = {
    lab1Pass: lab1ActivePass,
    lab4Pass: 'hunter2',
    lab5Pass: 'roast2026',
    lab6Pass: 'welcome1',
    lab7Pass: 'montoya',
    lab8Pass: 'qwerty',
    lab9Otp: '7391',
    lab10Pass: 'espresso',
    lab12Pass: 'letmein',
    lab13Otp: '6190',
    lab14Pass: 'roast2026'
};

export const labs = [
    // =========================================================================
    // LAB 01: Username enumeration via different responses (APPRENTICE)
    // =========================================================================
    {
        id: 'lab-1',
        number: '01',
        level: 'APPRENTICE',
        title: 'Username enumeration via different responses',
        wsaUrl: 'https://portswigger.net/web-security/authentication/password-based/lab-username-enumeration-via-different-responses',
        httpMethod: 'POST',
        endpointPrefix: '/login  →  ',
        filterBadge: 'ATTEMPT RUNNER · VERBOSE ERROR',
        authMode: 'attempt-runner',
        backendFile: 'login_controller.py',
        storyChapter: 'Act I · Chapter 01: Opening Day at Bean Counter Cafe',
        storyTitle: 'The Chatty Login Counter ("Invalid username" vs. "Incorrect password")',
        objective: 'Test the 5 customer usernames in the real Bean Counter Store login form to spot which single account replies differently (shuffled each session!), run the Brute-Force Terminal to uncover its password, and sign in to enter the store.',
        sandboxGoal: 'Enumerate valid customer, brute-force password & enter store',
        conceptTitle: 'Testing Usernames & Spotting Reply Clues',
        conceptIntro: 'In the foundation guide, you saw how a server answers every login try with HTTP messages. When a login page returns one sentence for unknown names and a different sentence when the username exists, trying a list of names lets an observer spot who actually has an account.',
        customWorkbench: StoreLoginEnumerationWorkbench,
        workbenchMode: 'diff-resp',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        getChallengeTarget: () => ({
            user: lab1ActiveUser,
            pass: lab1ActivePass,
            users: LAB1_USERS,
            wordlist: LAB1_PASSWORDS
        }),
        storyBridge: 'Hey! Bean Counter Store just launched its brand-new customer portal today. I\'m curious whether its login page accidentally gives away which customer accounts actually exist—try the 5 customer usernames inside the real store login below and watch the replies!',
        defenderReaction: 'Dev Log (Ch 01): "Friendly error sentences save support emails—if someone mistypes their username, tell them nicely!"',
        companionDialogue: {
            briefing: 'Start on the Bean Counter Store login card! Click through all 5 candidate customer names one after another and watch the Server Reply Log for which single user returns a different reply.',
            solved: 'Welcome inside Bean Counter Store! You spotted the valid shuffled account from its reply difference, cracked its password in the terminal, and signed right in!',
            blocked: 'Still rejected! Compare every Server Reply in the Observation Log—4 usernames reply "Invalid username", while 1 real customer replies "Incorrect password".'
        },
        vulnerabilitySummary: 'The login handler checks user existence before verifying the password hash and prints two distinct error strings ("Invalid username" vs. "Incorrect password").',
        labAnalogy: 'A bouncer saying "You are not on any list" to strangers, but "Right name, wrong secret handshake!" to actual club members.',
        bullets: [
            'Test all 5 candidate usernames one by one inside the real Bean Counter Store login form.',
            'Spot the single account whose server reply changes from <code>"Invalid username"</code> to <code>"Incorrect password"</code>.',
            'Target that discovered username in the Brute-Force Terminal, let it type the password, and type it into the store login!'
        ],
        scene: authLab1DiffRespScene,
        sceneCue: 'how "Invalid username" flips to "Incorrect password" as soon as a real username hits the server.',
        hints: [
            'Click each of the 5 username pills one at a time inside Bean Counter Store and press Sign In with a dummy password (such as test123).',
            'Watch the Server Reply Observation Log: 4 names return "Invalid username", while 1 shuffled customer returns "Incorrect password"!',
            'Enter that confirmed username into the Brute-Force Terminal, click "⚡ Brute Force Password", and type the glowing recovered password into the Store Login!'
        ],
        hint: 'Enumerate the 1 shuffled valid username across the 5 names in the store form, crack its password in the terminal, and sign in.',
        probes: [
            { label: 'RUN:USERS (5 names)', value: 'RUN:USERS' },
            { label: 'username=noah&password=123', value: 'username=noah&password=123' }
        ],
        codeLines: [
            { num: 1, code: 'user = db.find_user(req.form["username"])', active: true },
            { num: 2, code: 'if not user:', active: true },
            { num: 3, code: '    return "Invalid username", 200  # Leaks non-existent user', active: true },
            { num: 4, code: 'if not check_password(user, req.form["password"]):', active: true },
            { num: 5, code: '    return "Incorrect password", 200  # Leaks valid username!', active: true },
            { num: 6, code: 'return redirect("/my-account", session=new_session(user))', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawUpper = p.raw.toUpperCase();

            if (rawUpper === 'RUN:USERS') {
                const { rows, matched } = evaluateAttemptBatch(LAB1_USERS, (u) => {
                    const exists = u === lab1ActiveUser;
                    return {
                        status: '200 OK',
                        body: exists ? 'Incorrect password' : 'Invalid username',
                        highlight: exists,
                        latencyMs: exists ? 42 : 19
                    };
                });
                return buildAuthResult({
                    steps: [
                        { label: '1. Batch Scope', value: '5 candidate usernames tested with dummy password', highlight: false },
                        { label: '2. Anomaly Detected', value: `"${matched?.candidate}" returned "Incorrect password" (valid user!)`, highlight: true }
                    ],
                    filterSummary: 'ENUMERATION ANOMALY FOUND',
                    joinedPath: 'Batch POST /login (5 usernames × "test123")',
                    output: `Attempt Runner completed 5 username probes.\nMatch spotted → "${matched?.candidate}" replied "Incorrect password" instead of "Invalid username".\nNext step: brute-force passwords for "${matched?.candidate}" in the terminal.`,
                    activeLines: [1, 2, 3, 4, 5],
                    statusCode: '200 OK',
                    companionMood: 'probe',
                    companionMessage: `Notice "${matched?.candidate}" replied "Incorrect password"! Now use the Brute-Force Terminal to uncover ${matched?.candidate}'s password.`,
                    extra: { authPanel: { mode: 'attempt-runner', title: '5-Username Enumeration Run', rows } }
                });
            }

            if (rawUpper.startsWith('RUN:PASS')) {
                const targetUser = (p.raw.split(':')[2] || 'alice').trim().toLowerCase();
                const { rows, matched } = evaluateAttemptBatch(LAB1_PASSWORDS, (pw) => {
                    const hit = targetUser === lab1ActiveUser && pw === lab1ActivePass;
                    return {
                        status: hit ? '302 Found' : '200 OK',
                        body: hit ? `Location: /my-account (${targetUser})` : (targetUser === lab1ActiveUser ? 'Incorrect password' : 'Invalid username'),
                        isMatch: hit,
                        latencyMs: hit ? 46 : (targetUser === lab1ActiveUser ? 40 : 18)
                    };
                });
                const isSolved = Boolean(matched);
                return buildAuthResult({
                    steps: [
                        { label: '1. Target Username', value: targetUser, highlight: true },
                        { label: '2. Password Run', value: isSolved ? `Matched "${matched.candidate}" → 302 Found` : 'No password matched for this username', isTarget: isSolved }
                    ],
                    filterSummary: isSolved ? 'LOGIN CREDENTIALS FOUND' : 'NO MATCH',
                    joinedPath: `Batch POST /login (${targetUser} × wordlist)`,
                    output: isSolved
                        ? `HTTP/1.1 302 Found\nLocation: /store?id=${lab1ActiveUser}\n\nSigned in as ${lab1ActiveUser} with password "${matched.candidate}"!`
                        : `Tested wordlist against "${targetUser}" — none signed in. Check you enumerated the right username first!`,
                    activeLines: isSolved ? [1, 4, 6] : [1, 2, 3, 4, 5],
                    isTarget: isSolved,
                    statusCode: isSolved ? '302 Found' : '200 OK',
                    companionMood: isSolved ? 'solved' : 'blocked',
                    companionMessage: isSolved
                        ? `Signed in as ${lab1ActiveUser} using "${matched.candidate}"!`
                        : `None matched for "${targetUser}". Enumerate the 5 usernames in Bean Counter Store first.`,
                    extra: { authPanel: { mode: 'attempt-runner', title: `Password Run (${targetUser})`, rows } }
                });
            }

            const u = (p.params.username || '').toLowerCase();
            const pw = p.params.password || '';
            if (u === lab1ActiveUser && pw === lab1ActivePass) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Username Check', value: `${lab1ActiveUser} exists`, highlight: true },
                        { label: '2. Password Check', value: 'Password matched → session issued', isTarget: true }
                    ],
                    filterSummary: 'AUTHENTICATED TO STORE',
                    joinedPath: `POST /login (username=${u})`,
                    output: `HTTP/1.1 302 Found\nLocation: /store?user=${lab1ActiveUser}\nSet-Cookie: session=cafe_${lab1ActiveUser}_01\n\nWelcome back, ${lab1ActiveUser}!`,
                    activeLines: [1, 4, 6],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: `Awesome! You entered Bean Counter Store as ${lab1ActiveUser}!`
                });
            }

            const exists = u === lab1ActiveUser;
            return buildAuthResult({
                steps: [
                    { label: '1. Username Check', value: exists ? `${u} found` : `"${u || '(empty)'}" not found`, highlight: exists },
                    { label: '2. Response Message', value: exists ? 'Incorrect password' : 'Invalid username', status: 'blocked' }
                ],
                filterSummary: exists ? 'VALID USER (WRONG PASS)' : 'UNKNOWN USER',
                joinedPath: `POST /login (username=${u || '(empty)'})`,
                output: `HTTP/1.1 200 OK\n\n${exists ? 'Incorrect password' : 'Invalid username'}`,
                activeLines: exists ? [1, 4, 5] : [1, 2, 3],
                statusCode: '200 OK',
                companionMood: exists ? 'probe' : 'briefing',
                companionMessage: exists
                    ? `"${u}" exists—the reply changed to "Incorrect password"! Now brute-force "${u}"'s password in the terminal.`
                    : 'Keep testing the remaining candidate names inside Bean Counter Store.'
            });
        },
        quizPool: [
            {
                question: 'Why did returning "Incorrect password" allow username enumeration even though the login failed?',
                options: [
                    'Only existing accounts reach the password check and produce "Incorrect password", distinguishing them from unknown users',
                    'It revealed the user\'s raw password in plaintext',
                    'It disabled HTTPS for that account'
                ],
                correctIndex: 0,
                explanation: 'Any difference between "user missing" and "password wrong" tells an attacker which usernames exist.'
            },
            {
                question: 'What is the clean defense against verbose login username leaks?',
                options: [
                    'Return the exact same generic message ("Invalid username or password") with uniform timing for both errors',
                    'Change POST /login to GET /login',
                    'Hide the username box in CSS'
                ],
                correctIndex: 0,
                explanation: 'Uniform error wording, status codes, byte lengths, and timing stop callers from distinguishing real accounts.'
            },
            {
                question: 'Why does narrowing down a valid username first save effort before password guessing?',
                options: [
                    'You only need to test candidate passwords against confirmed accounts rather than every combination',
                    'Passwords do not need to be checked once the username is known',
                    'Valid usernames ignore password hashing'
                ],
                correctIndex: 0,
                explanation: 'Confirming valid accounts slashes the search space from N usernames × M passwords down to M guesses.'
            },
            {
                question: 'In a typical HTTP login flow, which response status confirms a guess succeeded?',
                options: [
                    '302 Found redirecting to the account page (with a new Set-Cookie)',
                    '404 Not Found',
                    '200 OK displaying "Invalid username"'
                ],
                correctIndex: 0,
                explanation: 'Successful web logins commonly reply with a 302 redirect and session cookie instead of re-rendering the form.'
            }
        ]
    },

    // =========================================================================
    // LAB 02: 2FA simple bypass (APPRENTICE)
    // =========================================================================
    {
        id: 'lab-2',
        number: '02',
        level: 'APPRENTICE',
        title: '2FA simple bypass',
        wsaUrl: 'https://portswigger.net/web-security/authentication/multi-factor/lab-2fa-simple-bypass',
        httpMethod: 'HTTP',
        endpointPrefix: '',
        filterBadge: 'REQUEST EDITOR · STEP-2 SKIP',
        authMode: 'request-editor',
        backendFile: 'mfa_guard.js',
        storyChapter: 'Act I · Chapter 02: Midnight Hotfix — Bolting On 2FA',
        storyTitle: 'Two-Step Checkpoints That Forget To Check Step 2',
        objective: 'You hold carlos\'s leaked Step-1 password ("montoya"), yet lack his phone. Test whether protected account pages stay truly sealed before Step 2 finishes.',
        sandboxGoal: 'Access carlos\'s account without passing /login2',
        conceptTitle: 'How Two-Step Login (2FA) & Halfway States Work',
        conceptIntro: 'Before opening this sandbox, explore how two-step authentication (2FA) splits sign-in into Step 1 (password) and Step 2 (a temporary phone code). A proper server puts your browser into a sealed halfway state after Step 1 so protected pages remain locked until Step 2 clears.',
        conceptSim: TwoStepPhoneSim,
        conceptSimTitle: 'Try It Yourself: Normal Two-Step Login With Maya\'s Phone',
        conceptSimDesc: 'Clear Step 1 inside Bean Counter Cafe, notice the sealed halfway state at /login2, and inspect Maya\'s SMS code on the right before opening her rewards.',
        customWorkbench: TwoFactorStoreWorkbench,
        workbenchMode: 'simple-skip',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        storyBridge: 'Nice catch on Lab 1! Shaken by how easily accounts could be discovered, the coffee shop developers worked overnight to bolt a 4-digit SMS check (/login2) right onto their login flow. Still, let\'s check whether they remembered to verify Step 2 on the account page itself!',
        defenderReaction: 'Dev Log (Ch 02): "The login page sends every visitor straight to /login2 right after Step 1—nobody sees /my-account without a phone!"',
        companionDialogue: {
            briefing: 'First inspect what Step 1 (/login with carlos:montoya) sends back in its HTTP headers. Once you hold that Step-1 session card, test whether /my-account actually insists on Step 2!',
            solved: 'Wide open! Setting a logged-in session at Step 1 without enforcing an mfa_done check on /my-account turned Step 2 into a hallway poster—next up, recovery hotfixes in Chapter 03!',
            blocked: 'Guessing random 4-digit codes on /login2 keeps failing. Think like Chapter 02\'s story: once Step 1 hands you a session cookie, what else can your browser request?'
        },
        vulnerabilitySummary: 'POST /login creates a full session cookie and merely asks the browser to visit /login2 next; /my-account only checks req.cookies.session without enforcing mfaVerified === true.',
        labAnalogy: 'Handing a guest a full VIP wristband at the ticket desk while asking them to "please stop by security check 2" on the honor system.',
        bullets: [
            'Completing Step 1 (<code>POST /login</code> with <code>carlos:montoya</code>) gives you a valid <code>session</code> cookie.',
            '<code>/login2</code> rejects wrong 4-digit codes, yet never downgrades your session.',
            'Request <code>/my-account</code> directly with Step-1\'s session cookie to test if Step 2 is enforced.'
        ],
        scene: authLab2SimpleBypassScene,
        sceneCue: 'how /login hands out a valid session right at Step 1, letting a direct request to /my-account skip /login2.',
        hints: [
            'First send "/login" with username=carlos&password=montoya (probe 1) and check the Set-Cookie header in the reply.',
            'Notice /login already set "session=carlos_step1" before you ever visited /login2.',
            'Now send a direct request to "/my-account" carrying "Cookie: session=carlos_step1".'
        ],
        hint: 'Log in Step 1 as carlos:montoya to obtain session=carlos_step1, then request /my-account directly.',
        probes: [
            { label: '1. Step 1 Login (/login)', value: '/login | username=carlos&password=montoya' },
            { label: '2. Try OTP on /login2', value: '/login2 | Cookie: session=carlos_step1 | mfa-code=0000' },
            { label: '3. Check /my-account (no cookie)', value: '/my-account' }
        ],
        codeLines: [
            { num: 1, code: 'app.post("/login", (req, res) => {', active: true },
            { num: 2, code: '  res.cookie("session", signUser(user)); // Already trusted!', active: true },
            { num: 3, code: '  return res.redirect("/login2");', active: true },
            { num: 4, code: '});', active: true },
            { num: 5, code: 'app.get("/my-account", (req, res) => {', active: true },
            { num: 6, code: '  if (!req.cookies.session) return res.redirect("/login");', active: true },
            { num: 7, code: '  // Missing check: if (!session.mfaPassed) return redirect("/login2")', active: false, comment: true },
            { num: 8, code: '  return res.send(accountPage(req.cookies.session));', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const path = p.path || (p.params.username ? '/login' : '/my-account');
            const cookieSession = p.cookies.session || p.params.session || '';

            if (path === '/login' || (p.params.username && p.params.password)) {
                const u = (p.params.username || '').toLowerCase();
                const pw = p.params.password || '';
                if (u === 'carlos' && pw === 'montoya') {
                    return buildAuthResult({
                        steps: [
                            { label: '1. Step 1 Auth', value: 'carlos:montoya verified', highlight: true },
                            { label: '2. Issued Cookie', value: 'Set-Cookie: session=carlos_step1 → Redirect to /login2', highlight: true }
                        ],
                        filterSummary: 'STEP 1 COMPLETE (PENDING 2FA)',
                        joinedPath: 'POST /login (username=carlos)',
                        output: 'HTTP/1.1 302 Found\nLocation: /login2\nSet-Cookie: session=carlos_step1\n\n[Note: Server issued session=carlos_step1 BEFORE /login2 completed!]',
                        activeLines: [1, 2, 3, 4],
                        statusCode: '302 Found',
                        companionMood: 'probe',
                        companionMessage: 'Step 1 gave you "Cookie: session=carlos_step1" and tried to send you to /login2. Try requesting /my-account directly with that cookie!'
                    });
                }
                return buildAuthResult({
                    steps: [{ label: '1. Step 1 Check', value: 'Invalid credentials (known carlos pass is montoya)', status: 'blocked' }],
                    filterSummary: 'STEP 1 FAILED',
                    joinedPath: 'POST /login',
                    output: 'HTTP/1.1 200 OK\nInvalid username or password.',
                    activeLines: [1],
                    statusCode: '200 OK',
                    companionMood: 'blocked',
                    companionMessage: 'Use carlos and montoya on /login first to obtain carlos\'s Step-1 session cookie.'
                });
            }

            if (path.startsWith('/login2')) {
                return buildAuthResult({
                    steps: [
                        { label: '1. /login2 Check', value: '4-digit OTP code rejected', status: 'blocked' },
                        { label: '2. Session Status', value: 'Notice session=carlos_step1 was NOT cleared', highlight: true }
                    ],
                    filterSummary: 'WRONG MFA CODE',
                    joinedPath: 'POST /login2',
                    output: 'HTTP/1.1 200 OK\nIncorrect security code.\n(Hint: Do you even have to pass /login2 to open /my-account?)',
                    activeLines: [3],
                    statusCode: '200 OK',
                    companionMood: 'blocked',
                    companionMessage: 'That phone code was wrong—wait: instead of guessing /login2, request /my-account with Cookie: session=carlos_step1!'
                });
            }

            if (path.startsWith('/my-account') && cookieSession === 'carlos_step1') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Direct Route', value: 'GET /my-account with Cookie: session=carlos_step1', highlight: true },
                        { label: '2. Missing MFA Gate', value: '/my-account skipped checking mfaVerified — Full Access!', isTarget: true }
                    ],
                    filterSummary: '2FA BYPASSED!',
                    joinedPath: 'GET /my-account (Cookie: session=carlos_step1)',
                    output: 'HTTP/1.1 200 OK\nLogged in as: carlos (Bean Counter Admin)\nEmail: carlos@bean-counter.cafe\n[2FA Step 2 completely bypassed!]',
                    activeLines: [5, 6, 8],
                    isTarget: true,
                    statusCode: '200 OK',
                    companionMood: 'solved',
                    companionMessage: 'Boom! Opening /my-account directly with the Step-1 session cookie bypassed 2FA completely!'
                });
            }

            return buildAuthResult({
                steps: [{ label: '1. Cookie Check', value: 'No session=carlos_step1 cookie attached → Redirected to /login', status: 'blocked' }],
                filterSummary: 'UNAUTHENTICATED REDIRECT',
                joinedPath: `GET ${path}`,
                output: 'HTTP/1.1 302 Found\nLocation: /login\n\nPlease log in first.',
                activeLines: [5, 6],
                statusCode: '302 Found',
                companionMood: 'briefing',
                companionMessage: 'Without a session cookie, /my-account bounces to /login. Send /login first, then pass Cookie: session=carlos_step1 to /my-account!'
            });
        },
        quizPool: [
            {
                question: 'What mistake allowed skipping /login2 straight to /my-account?',
                options: [
                    'Step 1 already set a valid session cookie and /my-account never checked whether Step 2 (2FA) had completed',
                    'The 4-digit code was written in HTML comments',
                    'Cookies cannot expire on HTTPS sites'
                ],
                correctIndex: 0,
                explanation: 'Issuing a privileged session at Step 1 without tracking mfaVerified lets any client jump straight to /my-account.'
            },
            {
                question: 'How should a multi-step 2FA login prevent Step-2 skipping?',
                options: [
                    'Keep the session in a separate pre-2FA / pending state until Step 2 succeeds, and verify mfaVerified===true on every protected route',
                    'Only show the link to /my-account after /login2 succeeds in CSS',
                    'Use a GET form instead of POST on /login2'
                ],
                correctIndex: 0,
                explanation: 'Every protected route must enforce full 2FA completion on the server rather than trusting browser navigation order.'
            },
            {
                question: 'Why did failing /login2 with 0000 NOT stop the bypass in Lab 02?',
                options: [
                    '/login2 printed an error yet left the Step-1 session cookie valid for /my-account',
                    '0000 is always the universal backup PIN',
                    '/my-account disables all cookies'
                ],
                correctIndex: 0,
                explanation: 'Because the Step-1 cookie remained accepted by /my-account, /login2 errors never revoked access.'
            },
            {
                question: 'What should happen if someone requests /my-account while still in the halfway 2FA state?',
                options: [
                    'The server redirects or denies with 401/302 back to /login2 without exposing any account data',
                    'It displays half of the loyalty points',
                    'It sets a stay-logged-in cookie'
                ],
                correctIndex: 0,
                explanation: 'Halfway sessions must only have permission to view and submit /login2.'
            }
        ]
    },

    // =========================================================================
    // LAB 03: Password reset broken logic (PRACTITIONER + Inbox)
    // =========================================================================
    {
        id: 'lab-3',
        number: '03',
        level: 'PRACTITIONER',
        title: 'Password reset broken logic',
        wsaUrl: 'https://portswigger.net/web-security/authentication/other-mechanisms/lab-password-reset-broken-logic',
        httpMethod: 'POST',
        endpointPrefix: '/forgot-password',
        filterBadge: 'REQUEST EDITOR · INBOX TOKEN',
        authMode: 'request-editor',
        hasInbox: true,
        backendFile: 'password_reset.php',
        storyChapter: 'Act I · Chapter 03: "I Lost My Phone!" — Email Recovery',
        storyTitle: 'The Unbound Password-Reset Token',
        objective: 'Request a legitimate password reset for your own test account ("wiener"), examine how the final reset form identifies the user, and take over carlos\'s password.',
        sandboxGoal: 'Reset carlos\'s password cleanly using your session flow',
        conceptTitle: 'How Email Password Reset Links & Forms Work',
        conceptIntro: 'When customers forget a password or lose their phone, sites email a temporary single-use reset token inside a link. Clicking that link opens a "Set New Password" form carrying the secret token back to the server so it knows an email owner authorized the change.',
        conceptSim: ResetInboxSim,
        conceptSimTitle: 'Try It Yourself: Normal Reset Link Inside Maya\'s Inbox',
        conceptSimDesc: 'Send a password-reset email, open the one-time token link delivered to Maya\'s Inbox, and save matching new passwords.',
        customWorkbench: RecoveryAndCookieWorkbench,
        workbenchMode: 'reset-unbound',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        storyBridge: 'Way to spot that missing door lock in Lab 2! After that breach, the developers sealed /my-account so 2FA is strictly enforced now. Since locked-out customers started calling about lost phones, the shop hurriedly shipped Forgot Password email links—let\'s inspect how the reset form identifies whose password gets changed!',
        defenderReaction: 'Dev Log (Ch 03): "Only wiener ever receives wiener\'s secret token by email—nobody else can read it!"',
        companionDialogue: {
            briefing: 'Start by triggering a normal reset request for "wiener" and reading your Email Inbox. Then examine every parameter inside the second confirmation request carefully!',
            solved: 'Account taken over! The server verified your token was unused, yet forgot to check whether that token belonged to the submitted username!',
            blocked: 'Request your own token first via Probe #1, read the token inside the Inbox panel, and check every field carried inside the final POST request.'
        },
        vulnerabilitySummary: 'The password reset confirmation form submits a hidden/editable username parameter alongside temp-forgot-password-token, and the server never verifies that the token belongs to that submitted username.',
        labAnalogy: 'A valet verifies your parking ticket is genuine, then lets you write any car\'s license plate number on the pickup slip.',
        bullets: [
            'Check the <strong>Inbox Panel</strong> after submitting <code>action=request&amp;username=wiener</code>.',
            'Look at the final reset request: it sends <code>temp-forgot-password-token</code>, <code>username</code>, <code>new-password-1</code>, and <code>new-password-2</code>.',
            'Test whether the token is bound to <code>wiener</code> or blindly applies to <code>username=carlos</code>!'
        ],
        scene: authLab3ResetLogicScene,
        sceneCue: 'how clicking the emailed link opens the reset form first—and how changing its hidden username field swaps whose account gets saved.',
        hints: [
            'Click probe #1 ("action=request&username=wiener") and inspect the Inbox panel to grab your active token: tk_wiener_8842.',
            'Notice probe #2 sends action=reset with temp-forgot-password-token=tk_wiener_8842 and username=wiener.',
            'Change username=wiener to username=carlos in that second request so your valid token resets carlos\'s password!'
        ],
        hint: 'Request a reset token for wiener (check Inbox for tk_wiener_8842), then submit POST /forgot-password with username=carlos.',
        probes: [
            { label: '1. Request reset for wiener', value: 'action=request&username=wiener' },
            { label: '2. Normal reset (wiener)', value: 'action=reset&temp-forgot-password-token=tk_wiener_8842&username=wiener&new-password-1=espresso99&new-password-2=espresso99' }
        ],
        codeLines: [
            { num: 1, code: '$token = $_POST["temp-forgot-password-token"];', active: true },
            { num: 2, code: 'if (!is_valid_active_token($token)) die("Invalid token");', active: true },
            { num: 3, code: '// BUG: Reads username from POST instead of looking up token.owner!', active: false, comment: true },
            { num: 4, code: '$targetUser = $_POST["username"];', active: true },
            { num: 5, code: 'update_password($targetUser, $_POST["new-password-1"]);', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const action = (p.params.action || (p.params['temp-forgot-password-token'] ? 'reset' : 'request')).toLowerCase();
            const token = p.params['temp-forgot-password-token'] || p.params.token || '';
            const targetUser = (p.params.username || '').toLowerCase();
            const np1 = p.params['new-password-1'] || p.params.password || '';
            const np2 = p.params['new-password-2'] || np1;

            const wienerInbox = [
                {
                    id: 'mail-1',
                    to: 'wiener@bean-counter.cafe',
                    subject: 'Bean Counter Cafe — Password Reset Link',
                    timestamp: 'Just now',
                    link: 'https://bean-counter.cafe/forgot-password?temp-forgot-password-token=tk_wiener_8842',
                    body: 'Click the link above to reset your password. Valid for 15 minutes.'
                }
            ];

            if (action === 'request' && !token) {
                const who = targetUser || 'wiener';
                return buildAuthResult({
                    steps: [
                        { label: '1. Reset Requested', value: `Generated token for "${who}"`, highlight: true },
                        { label: '2. Email Delivery', value: who === 'wiener' ? 'Delivered tk_wiener_8842 to wiener\'s Inbox' : `Sent reset email to ${who}@bean-counter.cafe (you cannot read ${who}'s inbox)`, highlight: true }
                    ],
                    filterSummary: who === 'wiener' ? 'TOKEN DELIVERED TO INBOX' : 'SENT TO EXTERNAL INBOX',
                    joinedPath: `POST /forgot-password (username=${who})`,
                    output: who === 'wiener'
                        ? 'HTTP/1.1 200 OK\nPlease check your email for a password reset link.\n\n[Inbox Updated: Token tk_wiener_8842]'
                        : `HTTP/1.1 200 OK\nEmail sent to ${who}@bean-counter.cafe — request one for your own account (wiener) so you have a valid token!`,
                    activeLines: [1],
                    statusCode: '200 OK',
                    companionMood: who === 'wiener' ? 'probe' : 'briefing',
                    companionMessage: who === 'wiener'
                        ? 'Check the Email Inbox panel—you now hold tk_wiener_8842! Next, use that token with action=reset and change username=carlos.'
                        : 'You cannot read carlos\'s email inbox, so request a reset for your own account "wiener" first.',
                    extra: { authPanel: { mode: 'request-editor', inboxMessages: who === 'wiener' ? wienerInbox : [] } }
                });
            }

            if (token !== 'tk_wiener_8842') {
                return buildAuthResult({
                    steps: [{ label: '1. Token Validation', value: `Token "${token || '(missing)'}" is invalid or expired`, status: 'blocked' }],
                    filterSummary: 'INVALID RESET TOKEN',
                    joinedPath: 'POST /forgot-password (reset)',
                    output: 'HTTP/1.1 400 Bad Request\nInvalid or expired reset token.\n(Tip: Request a token for wiener first: tk_wiener_8842)',
                    activeLines: [1, 2],
                    blocked: true,
                    statusCode: '400 Bad Request',
                    companionMood: 'blocked',
                    companionMessage: 'The server needs a genuine active token first—use tk_wiener_8842 from wiener\'s Inbox.',
                    extra: { authPanel: { mode: 'request-editor', inboxMessages: wienerInbox } }
                });
            }

            if (!np1 || np1 !== np2) {
                return buildAuthResult({
                    steps: [{ label: '1. Password Match', value: 'new-password-1 and new-password-2 must match and be non-empty', status: 'blocked' }],
                    filterSummary: 'PASSWORD MISMATCH',
                    joinedPath: 'POST /forgot-password (reset)',
                    output: 'HTTP/1.1 400 Bad Request\nPasswords do not match.',
                    activeLines: [1, 2],
                    statusCode: '400 Bad Request',
                    companionMood: 'blocked',
                    companionMessage: 'Include matching new-password-1 and new-password-2 values alongside temp-forgot-password-token.',
                    extra: { authPanel: { mode: 'request-editor', inboxMessages: wienerInbox } }
                });
            }

            if (targetUser === 'carlos') {
                return buildAuthResult({
                    steps: [
                        { label: '1. Token Verified', value: 'tk_wiener_8842 is active (not bound to wiener!)', highlight: true },
                        { label: '2. Password Overwritten', value: `Updated password for username="carlos" to "${np1}"!`, isTarget: true }
                    ],
                    filterSummary: 'ACCOUNT HIJACKED VIA RESET',
                    joinedPath: 'POST /forgot-password (token=tk_wiener_8842 → username=carlos)',
                    output: `HTTP/1.1 302 Found\nLocation: /login\n\n[Database] carlos's password was reset to "${np1}"!\nYou can now sign in as carlos.`,
                    activeLines: [1, 2, 4, 5],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: 'Clean catch! The reset endpoint validated the token without checking its owner, letting wiener\'s token overwrite carlos\'s password!',
                    extra: { authPanel: { mode: 'request-editor', inboxMessages: wienerInbox } }
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Token Verified', value: 'tk_wiener_8842 valid', highlight: true },
                    { label: '2. Target Updated', value: `Updated "${targetUser || 'wiener'}" (your own account)`, highlight: false }
                ],
                filterSummary: 'RESET OWN PASSWORD ONLY',
                joinedPath: `POST /forgot-password (username=${targetUser || 'wiener'})`,
                output: `HTTP/1.1 302 Found\nPassword updated for ${targetUser || 'wiener'}.\n(Notice the POST body accepted "username=${targetUser || 'wiener'}" directly!)`,
                activeLines: [1, 2, 4, 5],
                statusCode: '302 Found',
                companionMood: 'probe',
                companionMessage: 'That reset your own password! Look closely at the "username=wiener" field you sent—try changing it to "carlos" with the same token.',
                extra: { authPanel: { mode: 'request-editor', inboxMessages: wienerInbox } }
            });
        },
        quizPool: [
            {
                question: 'Why could wiener\'s reset token overwrite carlos\'s password in Lab 03?',
                options: [
                    'The server verified the token existed yet trusted the editable "username" field from the request instead of looking up the token\'s owner',
                    'carlos and wiener shared the exact same email inbox',
                    'Tokens always contain the plain password inside Base64'
                ],
                correctIndex: 0,
                explanation: 'Reset endpoints must resolve the target user strictly from the server-stored token record, never a client parameter.'
            },
            {
                question: 'How should a secure password-reset handler look up which account gets updated?',
                options: [
                    'Look up token_row = db.find_token(token) and update token_row.user_id on the server',
                    'Encrypt the username inside HTML hidden input with Base64',
                    'Allow any user if HTTP Referer contains /forgot-password'
                ],
                correctIndex: 0,
                explanation: 'Binding each token strictly to a server-side user ID eliminates parameter tampering completely.'
            },
            {
                question: 'Why should password-reset tokens also be invalidated immediately after first use?',
                options: [
                    'So a used recovery link cannot be replayed later if someone reads old browser history or email logs',
                    'So users never need passwords again',
                    'To turn 302 redirects into 404 responses'
                ],
                correctIndex: 0,
                explanation: 'Single-use expiration ensures recovery tokens cannot be reused after a reset completes.'
            },
            {
                question: 'In Lab 03, where did the reset token originally come from?',
                options: [
                    'A legitimate password-reset request for your own accessible account (wiener)',
                    'Brute-forcing the reset token space',
                    'Modifying Cookie: session'
                ],
                correctIndex: 0,
                explanation: 'Using an unprivileged valid token of your own against another username is classic broken authorization in recovery logic.'
            }
        ]
    },

    // =========================================================================
    // LAB 04: Username enumeration via subtly different responses (PRACTITIONER)
    // =========================================================================
    {
        id: 'lab-4',
        number: '04',
        level: 'PRACTITIONER',
        title: 'Username enumeration via subtly different responses',
        wsaUrl: 'https://portswigger.net/web-security/authentication/password-based/lab-username-enumeration-via-subtly-different-responses',
        httpMethod: 'POST',
        endpointPrefix: '/login  →  ',
        filterBadge: 'ATTEMPT RUNNER · BYTE / TYPO DIFF',
        authMode: 'attempt-runner',
        backendFile: 'login_service.rb',
        storyChapter: 'Act II · Chapter 04: Rebuilding the Main Login Form',
        storyTitle: 'Same Sentence, One Tiny Character Apart',
        objective: 'Compare subtle response clues across all 5 candidate usernames inside the storefront to discover which customer exists, then crack their password and enter the store.',
        sandboxGoal: 'Spot subtle reply outlier and sign in',
        conceptTitle: 'Inspecting Response Lengths & Tiny Punctuation Clues',
        conceptIntro: 'Every HTTP login reply carries BOTH the words printed on screen AND technical clues like status code and exact byte length. Even when two error pages look identical at a glance, a single missing period, extra space, or HTML comment shifts the response size by one byte.',
        customWorkbench: StoreLoginEnumerationWorkbench,
        workbenchMode: 'subtle-diff',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        getChallengeTarget: () => ({
            user: lab4ActiveUser,
            pass: LAB_SECRETS.lab4Pass,
            users: LAB1_USERS,
            wordlist: CANDIDATE_PASSWORDS
        }),
        storyBridge: 'After fixing Lab 3\'s recovery link, Bean Counter Cafe circled back to harden the main login error from Lab 1! Now both missing-user and wrong-password branches print "Invalid username or password"—yet the developers updated two separate templates by hand and dropped one tiny trailing punctuation mark.',
        defenderReaction: 'Dev Log (Ch 04): "Both wrong-username and wrong-password say Invalid username or password now—totally identical!"',
        companionDialogue: {
            briefing: 'Run the 10-username scan and watch BOTH the exact characters and Byte Length column—don\'t skim just the first few words!',
            solved: 'Sharp eyes! That missing trailing period shaved off 1 byte on Carlos\'s row and led straight to "hunter2"!',
            blocked: 'Do not skim too fast—look closely at the byte length and final character across all 10 candidate rows.'
        },
        vulnerabilitySummary: 'Unknown users return "Invalid username or password." (143 bytes) while existing users with a wrong password return "Invalid username or password" without the period (142 bytes).',
        labAnalogy: 'Two identical-looking printed receipts except legitimate customer receipts lack a tiny dot at the end—you only notice by weighing or measuring character length.',
        bullets: [
            'Even when wording looks similar, compare exact characters and <strong>Response Bytes</strong> in the Attempt Runner.',
            'Watch for a 1-byte difference between valid and invalid accounts.',
            'Once found, run the 10-password batch against that user to discover the password.'
        ],
        scene: authLab4SubtleDiffScene,
        sceneCue: 'how dropping a single trailing "." changes response byte length from 143 bytes down to 142 bytes.',
        hints: [
            'Run "RUN:USERS" and sort mentally by the Bytes column—nine rows are identical.',
            'Row #5 ("carlos") drops 1 byte because its message is missing the trailing ".".',
            'Run "RUN:PASS:carlos" to test the 10 passwords against carlos.'
        ],
        hint: 'Use the Attempt Runner on 10 usernames, find the 1-byte punctuation anomaly ("carlos"), then run the 10 passwords.',
        probes: [
            { label: 'RUN:USERS (10 names)', value: 'RUN:USERS' },
            { label: 'RUN:PASS:alice (10 passwords)', value: 'RUN:PASS:alice' }
        ],
        codeLines: [
            { num: 1, code: 'user = User.find_by(username: params[:username])', active: true },
            { num: 2, code: 'if user.nil?', active: true },
            { num: 3, code: '  @err = "Invalid username or password."  # 143 bytes total', active: true },
            { num: 4, code: 'elsif !user.verify(params[:password])', active: true },
            { num: 5, code: '  @err = "Invalid username or password"   # 142 bytes (missing .!)', active: true },
            { num: 6, code: 'end', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawUpper = p.raw.toUpperCase();

            if (rawUpper === 'RUN:USERS') {
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_USERNAMES, (u) => {
                    const exists = u === lab4ActiveUser;
                    return {
                        status: '200 OK',
                        bytes: exists ? 142 : 143,
                        snippet: exists ? 'Invalid username or password' : 'Invalid username or password.',
                        highlight: exists,
                        latencyMs: exists ? 39 : 21
                    };
                });
                return buildAuthResult({
                    steps: [
                        { label: '1. Batch Scope', value: '10 candidate usernames tested', highlight: false },
                        { label: '2. Byte Anomaly', value: `"${matched?.candidate}" returned 142 bytes vs 143 bytes (missing ".")`, highlight: true }
                    ],
                    filterSummary: '1-BYTE DIFF DETECTED',
                    joinedPath: 'Batch POST /login (10 usernames)',
                    output: `9 rows: 143 bytes ("Invalid username or password.")\n1 row ("${matched?.candidate}"): 142 bytes ("Invalid username or password") ← Missing period!`,
                    activeLines: [1, 2, 3, 4, 5],
                    statusCode: '200 OK',
                    companionMood: 'probe',
                    companionMessage: `Check row #5: "${matched?.candidate}" is 1 byte shorter (no period)! Run the 10 passwords on ${matched?.candidate} next.`,
                    extra: { authPanel: { mode: 'attempt-runner', title: '10-Username Byte-Length Run', rows } }
                });
            }

            if (rawUpper.startsWith('RUN:PASS')) {
                const targetUser = (p.raw.split(':')[2] || 'alice').trim().toLowerCase();
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_PASSWORDS, (pw) => {
                    const hit = targetUser === lab4ActiveUser && pw === LAB_SECRETS.lab4Pass;
                    return {
                        status: hit ? '302 Found' : '200 OK',
                        bytes: hit ? 312 : (targetUser === lab4ActiveUser ? 142 : 143),
                        snippet: hit ? `Location: /my-account (${targetUser})` : (targetUser === lab4ActiveUser ? 'Invalid username or password' : 'Invalid username or password.'),
                        isMatch: hit,
                        latencyMs: hit ? 45 : 38
                    };
                });
                const isSolved = Boolean(matched);
                return buildAuthResult({
                    steps: [
                        { label: '1. Target User', value: targetUser, highlight: true },
                        { label: '2. Result', value: isSolved ? `Matched "${matched.candidate}" → 302 Found` : 'No match', isTarget: isSolved }
                    ],
                    filterSummary: isSolved ? 'AUTHENTICATED' : 'NO MATCH',
                    joinedPath: `Batch POST /login (${targetUser})`,
                    output: isSolved ? `HTTP/1.1 302 Found\nSigned in as ${lab4ActiveUser} ("${matched.candidate}")!` : 'None of the 10 passwords worked for that user.',
                    activeLines: [1, 4, 5],
                    isTarget: isSolved,
                    statusCode: isSolved ? '302 Found' : '200 OK',
                    companionMood: isSolved ? 'solved' : 'blocked',
                    companionMessage: isSolved ? `Great eye! "${matched.candidate}" signed you in as ${lab4ActiveUser}!` : 'Make sure you target the 142-byte user.',
                    extra: { authPanel: { mode: 'attempt-runner', title: `10-Password Run (${targetUser})`, rows } }
                });
            }

            const u = (p.params.username || '').toLowerCase();
            const pw = p.params.password || '';
            if (u === lab4ActiveUser && pw === LAB_SECRETS.lab4Pass) {
                return buildAuthResult({
                    steps: [{ label: '1. Direct Sign-In', value: `${lab4ActiveUser} authenticated`, isTarget: true }],
                    filterSummary: 'AUTHENTICATED',
                    joinedPath: `POST /login (${lab4ActiveUser})`,
                    output: `HTTP/1.1 302 Found\nLocation: /my-account?id=${lab4ActiveUser}`,
                    activeLines: [1, 4],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: `Signed in as ${lab4ActiveUser}!`
                });
            }

            const exists = u === lab4ActiveUser;
            return buildAuthResult({
                steps: [{ label: '1. Reply Check', value: exists ? '142 bytes (no trailing period)' : '143 bytes (has trailing period)', highlight: exists }],
                filterSummary: exists ? '142 BYTES' : '143 BYTES',
                joinedPath: `POST /login (username=${u || '(empty)'})`,
                output: exists ? 'Invalid username or password' : 'Invalid username or password.',
                activeLines: [1, 2, 3, 4, 5],
                statusCode: '200 OK',
                companionMood: 'briefing',
                companionMessage: 'Run RUN:USERS in the Attempt Runner to compare byte lengths across all 10 names.'
            });
        },
        quizPool: [
            {
                question: 'Why did comparing response byte length catch an enumeration leak in Lab 04?',
                options: [
                    'Because two separate template branches differed by a single character (142 vs 143 bytes)',
                    'Because valid usernames always return HTTP 500',
                    'Because cookies change size on invalid usernames'
                ],
                correctIndex: 0,
                explanation: 'Automated comparison checks exact byte counts and status codes, catching 1-byte punctuation or whitespace differences immediately.'
            },
            {
                question: 'What is the safest way in code to ensure two login failure paths cannot diverge by a typo?',
                options: [
                    'Use a single shared failure handler/constant after running verification logic',
                    'Add random spaces at the end of every HTML page',
                    'Put the username check inside JavaScript in the browser'
                ],
                correctIndex: 0,
                explanation: 'Funneling all authentication failures through one single return statement eliminates copy-paste string drift.'
            },
            {
                question: 'During a batch check of 10 usernames, which columns help spot subtle differences quickly?',
                options: [
                    'HTTP Status, Response Byte Length, and Elapsed Milliseconds',
                    'CSS font-family and favicon URL',
                    'Browser tab title only'
                ],
                correctIndex: 0,
                explanation: 'Inspecting status, byte count, and timing highlights anomalies invisible to casual reading.'
            },
            {
                question: 'Why do attackers sometimes test a 10-name list twice?',
                options: [
                    'To confirm a 1-byte difference is consistent for that account rather than a random network jitter or timestamp',
                    'Because HTTP POST discards odd-numbered attempts',
                    'To trigger Base64 decoding'
                ],
                correctIndex: 0,
                explanation: 'Verifying consistency separates deterministic error variations from dynamic page content like CSRF tokens.'
            }
        ]
    },

    // =========================================================================
    // LAB 05: Username enumeration via response timing (PRACTITIONER)
    // =========================================================================
    {
        id: 'lab-5',
        number: '05',
        level: 'PRACTITIONER',
        title: 'Username enumeration via response timing',
        wsaUrl: 'https://portswigger.net/web-security/authentication/password-based/lab-username-enumeration-via-response-timing',
        httpMethod: 'POST',
        endpointPrefix: '/login  →  ',
        filterBadge: 'ATTEMPT RUNNER · TIMING + XFF',
        authMode: 'attempt-runner',
        backendFile: 'timing_auth.py',
        storyChapter: 'Act II · Chapter 05: Slow Hashing & Proxy Rate Limits',
        storyTitle: 'Timing Delays Behind a Trusting Reverse Proxy',
        objective: 'Find a way around the 3-try IP blocker, measure response timing to distinguish valid usernames from missing ones, and sign in.',
        sandboxGoal: 'Bypass IP block, enumerate via ms timing & log in',
        conceptTitle: 'What Is X-Forwarded-For, Where Is It Used, & Slow Hashing Time',
        conceptIntro: '<strong>What &amp; Where:</strong> Modern websites sit behind a <strong>reverse proxy</strong> (a load balancer or cloud firewall standing in front of the main app server).<br><strong>Why X-Forwarded-For exists:</strong> Because every customer\'s traffic funnels through the proxy\'s own internal IP (<code>10.0.0.5</code>), the backend would otherwise think <em>every</em> visitor shares the same IP! So the proxy pins an HTTP header called <code>X-Forwarded-For</code> onto each request carrying the visitor\'s IP so logs and rate-limiters tell users apart.<br><strong>Response Timing:</strong> Meanwhile, checking a real user\'s password runs a deliberately slow password scrambler (<strong>slow hashing</strong>)—sending a long password (like 20 <code>a</code>\'s) amplifies that timing delay for existing accounts while missing usernames exit immediately.',
        conceptSim: XffHeaderPreviewSim,
        conceptSimTitle: 'Try It Yourself: Interactive Reverse Proxy & 3-Strike IP Guard',
        conceptSimDesc: 'What to do: Click "Send Wrong Login Attempt" 3 times until it blocks (3/3), then click "↻ New Fake IP" and watch what happens when switching between Vulnerable (Trusts X-Forwarded-For) vs. Safe (Real Socket IP).',
        customWorkbench: StoreLoginEnumerationWorkbench,
        workbenchMode: 'timing-xff',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        getChallengeTarget: () => ({
            user: lab5ActiveUser,
            pass: LAB_SECRETS.lab5Pass,
            users: LAB1_USERS,
            wordlist: CANDIDATE_PASSWORDS
        }),
        storyBridge: 'Eagle eyes on Lab 4! Embarrassed by a one-byte period leak, the devs made every error byte-for-byte identical AND turned on a 3-attempt IP block! Notice in the storefront below: keep a long password (like 20 a\'s) to stretch the server\'s password-checking time, and watch XFF Strikes (don\'t let one IP hit 3/3 before testing all 5 names!).',
        defenderReaction: 'Dev Log (Ch 05): "Zero byte differences left, and every attacker IP gets blocked after 3 misses!"',
        companionDialogue: {
            briefing: 'Test the 5 customer names with a long password (such as the pre-filled 20-character string) and change X-Forwarded-For before any IP hits 3 misses. Watch the ms timing column in the Server Reply Log!',
            solved: 'Nice timing analysis! Fresh X-Forwarded-For headers bypassed the 3-try IP limit while the 820 ms hash pause pointed straight to the real user!',
            blocked: '403 IP blocked after 3 misses! Click "↻ Next IP" next to X-Forwarded-For in the store card to rotate your proxy header before testing remaining names.'
        },
        vulnerabilitySummary: 'Slow password hashing (intentionally slow verification used on valid accounts) only executes when the username exists (~820 ms delay on a long password vs ~12 ms for missing users), and the 3-strike IP counter trusts the editable X-Forwarded-For header.',
        labAnalogy: 'Checking your stopwatch outside a vault door that takes 1 second to spin its combination lock—but refuses to even touch the lock when the account name does not exist.',
        bullets: [
            'Click <code>↻ Next IP</code> (or edit <code>X-Forwarded-For</code>) every 2–3 tries so no header value stays blocked at 403.',
            'Real accounts run a slow password scrambler on whatever password you send: a long password stretches the delay to <strong>~820 ms vs ~12 ms</strong>.',
            'Once the slow-responding account appears in the Reply Log, target it in the terminal with XFF rotation enabled!'
        ],
        scene: authLab5TimingXffScene,
        sceneCue: 'why proxies add X-Forwarded-For, how rotating it gives fresh 3-try buckets, and why long passwords trigger ~820 ms slow hashing on real accounts.',
        hints: [
            'Notice in the Storefront: after 3 misses on the same X-Forwarded-For IP, the 4th try returns 403 Blocked—click "↻ Next IP" every couple of tries!',
            'With a fresh X-Forwarded-For and a long password (~20 chars), compare Elapsed ms across all 5 names: 4 reply in ~12 ms while 1 real user stalls at ~820 ms!',
            'Select that slow user in the terminal, tick "Rotate X-Forwarded-For IP header", click Brute Force Password, and sign into the store!'
        ],
        hint: 'Rotate X-Forwarded-For to avoid the 3-attempt IP block, use a long password to spot the ~820 ms hashing delay on the valid username, then crack its password.',
        probes: [
            { label: 'RUN:USERS (No XFF — hits block)', value: 'RUN:USERS:NO_XFF' },
            { label: 'RUN:USERS (+ XFF & 100-char pass)', value: 'RUN:USERS:XFF_LONG' },
            { label: 'RUN:PASS:alice (+ XFF rotation)', value: 'RUN:PASS:alice:XFF' }
        ],
        codeLines: [
            { num: 1, code: 'ip = req.headers.get("X-Forwarded-For", req.remote_addr)  # Editable!', active: true },
            { num: 2, code: 'if fail_count[ip] >= 3: return "Too many attempts", 403', active: true },
            { num: 3, code: 'user = db.find_user(req.form["username"])', active: true },
            { num: 4, code: 'if not user: return "Invalid username or password", 200  # ~12 ms!', active: true },
            { num: 5, code: 'if slow_hash(req.form["password"]) != user.hash:  # ~820 ms on long pass!', active: true },
            { num: 6, code: '    fail_count[ip] += 1; return "Invalid username or password", 200', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawUpper = p.raw.toUpperCase();

            if (rawUpper === 'RUN:USERS:NO_XFF' || rawUpper === 'RUN:USERS') {
                const { rows } = evaluateAttemptBatch(CANDIDATE_USERNAMES, (u, i) => {
                    if (i >= 3) {
                        return { status: '403 Blocked', snippet: 'IP blocked after 3 failures (no XFF rotation)', latencyMs: 5, blocked: true };
                    }
                    return { status: '200 OK', snippet: 'Invalid username or password', latencyMs: 12 };
                });
                return buildAuthResult({
                    steps: [
                        { label: '1. IP Tracking', value: 'All 10 requests sent from single IP (no X-Forwarded-For rotation)', status: 'blocked' },
                        { label: '2. Blocked at #4', value: 'Rows #4–#10 blocked before reaching username lookup!', status: 'blocked' }
                    ],
                    filterSummary: 'BLOCKED AFTER 3 TRIES',
                    joinedPath: 'Batch POST /login (same IP)',
                    output: 'Requests #1–#3 checked quickly (12 ms). Requests #4–#10 hit "Too many attempts" from the IP blocker!\nTry rotating X-Forwarded-For + using a long password (RUN:USERS:XFF_LONG).',
                    activeLines: [1, 2],
                    blocked: true,
                    statusCode: '403 Blocked',
                    companionMood: 'blocked',
                    companionMessage: 'Blocked after 3 tries! Notice line 1 reads "X-Forwarded-For" directly—run RUN:USERS:XFF_LONG next to rotate IPs.',
                    extra: { authPanel: { mode: 'attempt-runner', title: '10-Username Run (No XFF Rotation)', rows } }
                });
            }

            if (rawUpper === 'RUN:USERS:XFF_LONG') {
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_USERNAMES, (u, i) => {
                    const exists = u === lab5ActiveUser;
                    return {
                        extra: `XFF: 198.51.100.${i + 1}`,
                        status: '200 OK',
                        snippet: 'Invalid username or password',
                        latencyMs: exists ? 824 : 13,
                        highlight: exists
                    };
                });
                return buildAuthResult({
                    steps: [
                        { label: '1. XFF Bypass', value: 'Rotated X-Forwarded-For: 198.51.100.1..10 (0 blocks)', highlight: true },
                        { label: '2. Timing Spike', value: `"${matched?.candidate}" took 824 ms (vs ~13 ms) hashing long password!`, highlight: true }
                    ],
                    filterSummary: 'TIMING LEAK: 824 ms VS 13 ms',
                    joinedPath: 'Batch POST /login (XFF rotated + long password)',
                    output: `Zero IP blocks! Check Elapsed ms:\n"${matched?.candidate}" stalled 824 ms running slow password hashing while all other usernames returned in ~13 ms.`,
                    activeLines: [1, 3, 4, 5, 6],
                    statusCode: '200 OK',
                    companionMood: 'probe',
                    companionMessage: `Notice "${matched?.candidate}" took 824 ms vs 13 ms! Now test candidate passwords for ${matched?.candidate}.`,
                    extra: { authPanel: { mode: 'attempt-runner', title: 'Username Timing Run (+ XFF)', rows } }
                });
            }

            if (rawUpper.startsWith('RUN:PASS')) {
                const parts = p.raw.split(':');
                const targetUser = (parts[2] || lab5ActiveUser).trim().toLowerCase();
                const useXff = parts.includes('XFF');
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_PASSWORDS, (pw, i) => {
                    if (!useXff && i >= 3) {
                        return { status: '403 Blocked', snippet: 'IP blocked (rotate X-Forwarded-For!)', latencyMs: 4, blocked: true };
                    }
                    const hit = targetUser === lab5ActiveUser && pw === LAB_SECRETS.lab5Pass;
                    return {
                        extra: useXff ? `XFF: 198.51.100.${i + 20}` : '',
                        status: hit ? '302 Found' : '200 OK',
                        snippet: hit ? `Location: /my-account (${targetUser})` : 'Invalid username or password',
                        latencyMs: hit ? 89 : 84,
                        isMatch: hit
                    };
                });
                const isSolved = Boolean(matched);
                return buildAuthResult({
                    steps: [
                        { label: '1. Target User', value: targetUser, highlight: true },
                        { label: '2. XFF Header', value: useXff ? 'Rotated per request' : 'Same IP (blocked at #4)', highlight: useXff },
                        { label: '3. Outcome', value: isSolved ? `Matched "${matched.candidate}" → 302 Found` : 'Blocked before match', isTarget: isSolved }
                    ],
                    filterSummary: isSolved ? 'TIMING & XFF BYPASSED' : 'BLOCKED BY IP LIMIT',
                    joinedPath: `Batch POST /login (${targetUser})`,
                    output: isSolved ? `HTTP/1.1 302 Found\nSigned in as ${lab5ActiveUser} with "${matched.candidate}"!` : 'Blocked after 3 tries without X-Forwarded-For rotation.',
                    activeLines: isSolved ? [1, 3, 5] : [1, 2],
                    isTarget: isSolved,
                    blocked: !isSolved,
                    statusCode: isSolved ? '302 Found' : '403 Blocked',
                    companionMood: isSolved ? 'solved' : 'blocked',
                    companionMessage: isSolved ? `Solved! Rotating X-Forwarded-For carried you straight to "${matched.candidate}"!` : 'Rotate X-Forwarded-For before trying more passwords.',
                    extra: { authPanel: { mode: 'attempt-runner', title: '10-Password Run (+ XFF Rotation)', rows } }
                });
            }

            const u = (p.params.username || '').toLowerCase();
            const pw = p.params.password || '';
            if (u === lab5ActiveUser && pw === LAB_SECRETS.lab5Pass) {
                return buildAuthResult({
                    steps: [{ label: '1. Direct Sign-In', value: `${lab5ActiveUser} authenticated`, isTarget: true }],
                    filterSummary: 'AUTHENTICATED',
                    joinedPath: 'POST /login',
                    output: `HTTP/1.1 302 Found\nLocation: /my-account?id=${lab5ActiveUser}`,
                    activeLines: [1, 3, 5],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: `Signed in as ${lab5ActiveUser}!`
                });
            }

            const delay = u === lab5ActiveUser ? (pw.length >= 16 ? 824 : 92) : 13;
            return buildAuthResult({
                steps: [{ label: '1. Timing Observation', value: `Response took ${delay} ms`, highlight: delay > 200 }],
                filterSummary: `TIMING: ${delay} ms`,
                joinedPath: `POST /login (username=${u || '(empty)'})`,
                output: `HTTP/1.1 200 OK (${delay} ms)\nInvalid username or password`,
                activeLines: [1, 3, 4, 5, 6],
                statusCode: '200 OK',
                companionMood: 'briefing',
                companionMessage: 'Run RUN:USERS:XFF_LONG in the Attempt Runner to rotate IPs and measure hashing latency cleanly.'
            });
        },
        quizPool: [
            {
                question: 'Why did sending a 100-character password amplify the timing difference in Lab 05?',
                options: [
                    'Password hashing only ran for valid accounts, and a longer input took longer inside the hash loop while unknown accounts returned immediately',
                    'A long password automatically skips hashing',
                    'Long passwords disable X-Forwarded-For checks'
                ],
                correctIndex: 0,
                explanation: 'Long passwords increase hashing CPU time on existing accounts while non-existent accounts exit early.'
            },
            {
                question: 'How should a server avoid timing-based username leaks?',
                options: [
                    'Run a dummy password hash comparison even when the user is not found so both paths take comparable time',
                    'Disable password hashing completely',
                    'Return HTTP 500 for unknown usernames'
                ],
                correctIndex: 0,
                explanation: 'Performing constant-work dummy verification prevents skipping hash work from leaking account existence.'
            },
            {
                question: 'Why was X-Forwarded-For rotation able to reset the rate limiter?',
                options: [
                    'The app blindly trusted the client-editable X-Forwarded-For header as the IP key for tracking failed tries',
                    'X-Forwarded-For disables password hashing',
                    'Web proxies cache HTTP 302 redirects'
                ],
                correctIndex: 0,
                explanation: 'Only a trusted reverse proxy in front of the server should overwrite/append the real peer address rather than trusting arbitrary client headers.'
            },
            {
                question: 'Why might legitimate users behind the same office NAT router share an IP rate limit?',
                options: [
                    'All staff share one outbound public IP address seen by the website',
                    'All browsers share one hardcoded IP 127.0.0.1 globally',
                    'DNS resolves every username to the same IP'
                ],
                correctIndex: 0,
                explanation: 'Shared NAT IPs mean pure IP blocking can affect coworkers, which is why apps often combine account + IP signals carefully.'
            }
        ]
    },

    // =========================================================================
    // LAB 06: Broken brute-force protection, IP block (PRACTITIONER)
    // =========================================================================
    {
        id: 'lab-6',
        number: '06',
        level: 'PRACTITIONER',
        title: 'Broken brute-force protection, IP block',
        wsaUrl: 'https://portswigger.net/web-security/authentication/password-based/lab-broken-brute-force-protection-ip-block',
        httpMethod: 'POST',
        endpointPrefix: '/login  →  ',
        filterBadge: 'ATTEMPT RUNNER · COUNTER RESET',
        authMode: 'attempt-runner',
        backendFile: 'ip_strike_reset.js',
        storyChapter: 'Act II · Chapter 06: Dropping Proxy Trust, Counting Real Strikes',
        storyTitle: 'The Forgiving IP Strike Counter',
        objective: 'With IP header spoofing disabled, find a way to test all 10 candidate passwords for carlos without tripping the 3-attempt IP block.',
        sandboxGoal: 'Keep testing carlos past the 3-strike IP counter',
        conceptTitle: 'Failed-Attempt Strike Counters & Success Resets',
        conceptIntro: 'Sites normally track consecutive wrong tries on a strike counter and pause logins for a cooldown timer after hitting the limit. Most friendly sites wipe that counter back to zero as soon as any valid login succeeds so innocent typos don\'t linger.',
        conceptSim: LockoutBrowserSim,
        conceptSimTitle: 'Try It Yourself: Three Strikes & Cooldown Timer',
        conceptSimDesc: 'Click "Try Wrong Password" three times inside Bean Counter Cafe to watch the strike lights fill, lock, and count back down cleanly.',
        customWorkbench: StoreLoginEnumerationWorkbench,
        workbenchMode: 'ip-reset',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        getChallengeTarget: () => ({
            user: 'carlos',
            pass: LAB_SECRETS.lab6Pass,
            users: ['carlos'],
            wordlist: CANDIDATE_PASSWORDS
        }),
        storyBridge: 'Aha, Lab 5 caught them trusting proxy headers! So Bean Counter Cafe ripped out X-Forwarded-For completely and now tracks strikes strictly from your real connection. To stay friendly to honest regulars, though, any valid sign-in (such as your wiener:peter account) wipes that IP\'s strike counter back to zero!',
        defenderReaction: 'Dev Log (Ch 06): "X-Forwarded-For is gone—your real IP gets banned after 3 bad guesses! And clearing strikes on success feels courteous."',
        companionDialogue: {
            briefing: 'Run the straight-ahead password scan first to see your real IP freeze at guess #3. Now think: you already know one working account (wiener:peter)—what does logging in legitimately do to the counter?',
            solved: 'Clean interleaving! Slipping in your valid wiener:peter sign-in every two misses wiped the IP counter back to 0 every time!',
            blocked: 'Strike 3 froze your real IP! Look at line 3 of the server code—what clears the strike counter before it hits 3?'
        },
        vulnerabilitySummary: 'The IP rate limiter clears failCount[socketIp] = 0 on ANY successful login from that IP—allowing an attacker with valid credentials (wiener:peter) to reset the counter before strike 3.',
        labAnalogy: 'A coffee shop punch-card rule where three wrong guesses get you banned—unless you show your own valid VIP card after every second wrong guess to wipe the slate clean.',
        bullets: [
            'You cannot spoof IPs here: 3 wrong guesses in a row lock your IP.',
            'Successful login as <code>wiener:peter</code> resets your IP\'s strike count to <code>0</code>.',
            'Sequence: <code>carlos:g1</code>, <code>carlos:g2</code>, <code>wiener:peter</code> (resets 2 → 0), <code>carlos:g3</code>, ...'
        ],
        scene: authLab6IpResetScene,
        sceneCue: 'how wrong guesses light LEDs 1 → 2 → 3 (Locked 60s), and how a valid login from Alice wipes strikes right back to 0/3.',
        hints: [
            'Run "RUN:STRAIGHT" first to confirm that guessing 3 passwords for carlos in a row blocks at #3.',
            'Remember: you know a valid customer account (wiener:peter), and any valid login resets your IP\'s wrong-try counter to 0.',
            'Run "RUN:INTERLEAVE" to insert wiener:peter after every two guesses for carlos.'
        ],
        hint: 'Interleave wiener:peter every 2 wrong guesses for carlos so the IP counter resets to 0 before hitting 3.',
        probes: [
            { label: 'RUN:STRAIGHT (carlos only — locks)', value: 'RUN:STRAIGHT' },
            { label: 'Valid reset check (wiener:peter)', value: 'username=wiener&password=peter' }
        ],
        codeLines: [
            { num: 1, code: 'if (strikes[req.ip] >= 3) return res.status(403).send("Blocked 1m");', active: true },
            { num: 2, code: 'if (verify(username, password)) {', active: true },
            { num: 3, code: '  strikes[req.ip] = 0;  // Resets ANY wrong tries from this IP!', active: true },
            { num: 4, code: '  return res.redirect("/my-account");', active: true },
            { num: 5, code: '}', active: true },
            { num: 6, code: 'strikes[req.ip] = (strikes[req.ip] || 0) + 1;', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawUpper = p.raw.toUpperCase();

            if (rawUpper === 'RUN:STRAIGHT') {
                const { rows } = evaluateAttemptBatch(CANDIDATE_PASSWORDS, (pw, i) => {
                    if (i >= 3) {
                        return { status: '403 Blocked', snippet: 'IP locked at 3 strikes!', latencyMs: 5, blocked: true };
                    }
                    return { extra: `Strike ${i + 1}/3`, status: '200 OK', snippet: 'Invalid password (carlos)', latencyMs: 36 };
                });
                return buildAuthResult({
                    steps: [
                        { label: '1. Consecutive Fails', value: '3 failures in a row on carlos triggered IP lock', status: 'blocked' },
                        { label: '2. Remaining List', value: 'Guesses #4–#10 blocked before reaching carlos\'s password', status: 'blocked' }
                    ],
                    filterSummary: 'BLOCKED AT STRIKE 3',
                    joinedPath: 'Batch POST /login (carlos × 10 straight)',
                    output: 'Locked out after attempt #3! Because welcome1 sits further down the list, guessing straight fails.\nUse valid login "wiener:peter" every 2 tries to wipe your strikes!',
                    activeLines: [1, 6],
                    blocked: true,
                    statusCode: '403 Blocked',
                    companionMood: 'blocked',
                    companionMessage: 'Blocked at guess #3! Try RUN:INTERLEAVE so wiener:peter resets your IP counter after every two failed guesses.',
                    extra: { authPanel: { mode: 'attempt-runner', title: 'Straight Sequence (Blocked)', rows } }
                });
            }

            if (rawUpper === 'RUN:INTERLEAVE') {
                let strikes = 0;
                const sequence = [];
                for (let i = 0; i < CANDIDATE_PASSWORDS.length; i++) {
                    if (i > 0 && i % 2 === 0) sequence.push({ user: 'wiener', pass: 'peter', reset: true });
                    sequence.push({ user: 'carlos', pass: CANDIDATE_PASSWORDS[i], reset: false });
                }
                const rows = [];
                for (let idx = 0; idx < sequence.length; idx++) {
                    const item = sequence[idx];
                    if (item.reset) {
                        strikes = 0;
                        rows.push({
                            index: idx + 1,
                            candidate: 'wiener : peter',
                            extra: 'Counter → 0/3',
                            status: '302 Found',
                            bytes: 312,
                            latencyMs: 32,
                            snippet: 'Valid login cleared IP strikes!',
                            highlight: true
                        });
                        continue;
                    }
                    const hit = item.pass === LAB_SECRETS.lab6Pass;
                    if (!hit) strikes += 1;
                    rows.push({
                        index: idx + 1,
                        candidate: `carlos : ${item.pass}`,
                        extra: hit ? 'MATCH!' : `Strike ${strikes}/3`,
                        status: hit ? '302 Found' : '200 OK',
                        bytes: hit ? 312 : 142,
                        latencyMs: 38,
                        snippet: hit ? `Logged in as carlos!` : 'Invalid username or password',
                        isMatch: hit
                    });
                    if (hit) break;
                }
                return buildAuthResult({
                    steps: [
                        { label: '1. Interleaving Strategy', value: 'Inserted wiener:peter after every 2 failed carlos tries', highlight: true },
                        { label: '2. Result', value: `Strike counter never hit 3 → matched "carlos:${LAB_SECRETS.lab6Pass}"!`, isTarget: true }
                    ],
                    filterSummary: 'COUNTER RESET BYPASS',
                    joinedPath: 'Interleaved Batch POST /login',
                    output: `HTTP/1.1 302 Found\nInterleaved sequence bypassed the 3-strike IP block cleanly and logged in as carlos ("${LAB_SECRETS.lab6Pass}")!`,
                    activeLines: [2, 3, 4],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: `Smart! Signing in as wiener kept the IP strike count under 3 all the way down to "${LAB_SECRETS.lab6Pass}"!`,
                    extra: { authPanel: { mode: 'attempt-runner', title: 'Interleaved Sequence (Resets Every 2)', rows } }
                });
            }

            const u = (p.params.username || '').toLowerCase();
            const pw = p.params.password || '';
            if (u === 'carlos' && pw === LAB_SECRETS.lab6Pass) {
                return buildAuthResult({
                    steps: [{ label: '1. Direct Sign-In', value: 'carlos authenticated', isTarget: true }],
                    filterSummary: 'AUTHENTICATED AS CARLOS',
                    joinedPath: 'POST /login',
                    output: 'HTTP/1.1 302 Found\nLocation: /my-account?id=carlos',
                    activeLines: [2, 4],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: 'Signed in as carlos!'
                });
            }

            return buildAuthResult({
                steps: [{ label: '1. Sandbox Tip', value: 'Use RUN:STRAIGHT vs RUN:INTERLEAVE in the Attempt Runner', highlight: false }],
                filterSummary: 'READY FOR SEQUENCE',
                joinedPath: `POST /login (${u || 'carlos'})`,
                output: 'Compare RUN:STRAIGHT (blocks at #3) vs RUN:INTERLEAVE (resets via wiener:peter).',
                activeLines: [1, 2, 3],
                statusCode: '200 OK',
                companionMood: 'briefing',
                companionMessage: 'Click RUN:STRAIGHT first, then RUN:INTERLEAVE to watch wiener:peter reset the strike counter!'
            });
        },
        quizPool: [
            {
                question: 'Why did signing in as wiener reset the lockout counter while targeting carlos?',
                options: [
                    'Because the failed-try counter was tied only to the IP address and reset globally on ANY successful login from that IP',
                    'Because wiener is an administrator',
                    'Because IP addresses reset automatically every 2 requests'
                ],
                correctIndex: 0,
                explanation: 'Tracking strikes per (IP) without scoping to the target username lets an attacker\'s own valid login wipe failures against victims.'
            },
            {
                question: 'What is the clean fix for Lab 06\'s counter flaw?',
                options: [
                    'Track failed attempts per (IP + target username) or per target account independently so logging into Account A never clears failures on Account B',
                    'Block users after 1 typo forever',
                    'Move login parameters into cookies'
                ],
                correctIndex: 0,
                explanation: 'Isolating counters per account prevents another valid account login from resetting a brute-force defense.'
            },
            {
                question: 'How often did you have to insert wiener:peter if the block triggers at 3 consecutive failures?',
                options: [
                    'After every 2 wrong guesses (before the 3rd strike triggers)',
                    'After 10 wrong guesses',
                    'Only once after getting blocked'
                ],
                correctIndex: 0,
                explanation: 'Resetting at strike 2 keeps the counter from ever reaching the blocking threshold of 3.'
            },
            {
                question: 'Does this flaw require knowing X-Forwarded-For spoofing?',
                options: [
                    'No—all interleaved requests come from your single real IP address',
                    'Yes, it only works if X-Forwarded-For is blank',
                    'Yes, it requires two physical internet connections'
                ],
                correctIndex: 0,
                explanation: 'Because your own valid login clears your real IP\'s strike counter, no IP spoofing is needed.'
            }
        ]
    },

    // =========================================================================
    // LAB 07: Username enumeration via account lock (PRACTITIONER)
    // =========================================================================
    {
        id: 'lab-7',
        number: '07',
        level: 'PRACTITIONER',
        title: 'Username enumeration via account lock',
        wsaUrl: 'https://portswigger.net/web-security/authentication/password-based/lab-username-enumeration-via-account-lock',
        httpMethod: 'POST',
        endpointPrefix: '/login  →  ',
        filterBadge: 'ATTEMPT RUNNER · LOCKOUT ORACLE',
        authMode: 'attempt-runner',
        backendFile: 'account_lock.py',
        storyChapter: 'Act II · Chapter 07: Moving Locks Onto User Accounts',
        storyTitle: 'Locking Real Users While Ignoring Fake Ones',
        objective: 'Use repeated login bursts across the 5 customer names in the storefront to uncover who exists, fast-forward the cooldown, crack their password, and sign in.',
        sandboxGoal: 'Identify real account via lock warning & sign in',
        conceptTitle: 'Per-Account Lockouts vs. Generic Login Failures',
        conceptIntro: 'Instead of tracking IPs (which many people share on coffee-shop Wi-Fi), many systems attach failure counters directly to each customer account record in the database. Missing accounts don\'t have a row to count strikes on—only real accounts can enter a locked cooldown.',
        customWorkbench: StoreLoginEnumerationWorkbench,
        workbenchMode: 'account-lock',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        getChallengeTarget: () => ({
            user: lab7ActiveUser,
            pass: LAB_SECRETS.lab7Pass,
            users: LAB1_USERS,
            wordlist: CANDIDATE_PASSWORDS
        }),
        storyBridge: 'Nice interleaving in Lab 6! Tired of IP rate tricks failing, the cafe switched from blocking IPs to locking individual accounts after 5 wrong guesses! Notice what the storefront prints when 5 rapid failures hit an account that actually exists vs. one that doesn\'t.',
        defenderReaction: 'Dev Log (Ch 07): "No IP tricks can defeat locking the target account itself after 5 tries!"',
        companionDialogue: {
            briefing: 'Send a burst of 5 wrong guesses across each username in the list and watch which single account reacts differently!',
            solved: 'Account discovered via its lockout warning, cooldown cleared, and signed in cleanly as Carlos ("montoya")!',
            blocked: 'Account is temporarily frozen—wait out the simulated cooldown window before trying candidate passwords!'
        },
        vulnerabilitySummary: 'Failing 5 times on a non-existent username always returns "Invalid username or password", whereas failing 5 times on a real account returns a distinct lockout banner—enumerating valid users. Afterward, testing unlocked passwords (or null-password quirks) signs in.',
        labAnalogy: 'Knocking 5 times on 10 doors where 9 are painted fake walls, and only the real office puts up a "Back in 1 minute" sign.',
        bullets: [
            'Send 5 failed tries per candidate username to see which one prints the <strong>account lock warning</strong>.',
            'Once <code>carlos</code> is identified, simulate waiting 1 minute for the lock timer to reset.',
            'Test the 10-password batch against <code>carlos</code> cleanly.'
        ],
        scene: authLab7AccountLockScene,
        sceneCue: 'why 5 failures leave unknown users unchanged while locking a real account prints a distinct warning banner.',
        hints: [
            'Run "RUN:LOCK_SCAN" to try 5 misses against each of the 10 usernames.',
            'Row #5 ("carlos") flipped to "You have made too many incorrect login attempts..."—exposing carlos!',
            'Now run "RUN:UNLOCK_AND_PASS:carlos" to advance the 1-minute cooldown and sign in.'
        ],
        hint: 'Run 5 wrong attempts per user to see which one locks ("carlos"), simulate waiting 1 minute, and brute-force passwords.',
        probes: [
            { label: 'RUN:LOCK_SCAN (5× per user)', value: 'RUN:LOCK_SCAN' },
            { label: 'Test single login (carlos:wrong)', value: 'username=carlos&password=wrong' }
        ],
        codeLines: [
            { num: 1, code: 'user = db.find_user(req.form["username"])', active: true },
            { num: 2, code: 'if user and user.locked_until > now():', active: true },
            { num: 3, code: '    return "Too many incorrect login attempts. Try in 1 minute(s).", 200', active: true },
            { num: 4, code: 'if not user or not check_pw(user, req.form["password"]):', active: true },
            { num: 5, code: '    if user: user.increment_failures()  # Only real users ever lock!', active: true },
            { num: 6, code: '    return "Invalid username or password", 200', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawUpper = p.raw.toUpperCase();

            if (rawUpper === 'RUN:LOCK_SCAN' || rawUpper === 'RUN:USERS') {
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_USERNAMES, (u) => {
                    const exists = u === lab7ActiveUser;
                    return {
                        extra: '5 wrong tries',
                        status: '200 OK',
                        snippet: exists ? 'Too many incorrect login attempts. Try in 1 minute(s).' : 'Invalid username or password',
                        highlight: exists,
                        latencyMs: exists ? 48 : 19
                    };
                });
                return buildAuthResult({
                    steps: [
                        { label: '1. Lockout Probe', value: '5 failed tries sent to each of candidate usernames', highlight: false },
                        { label: '2. Lockout Oracle', value: `Only "${matched?.candidate}" triggered the lockout banner → user exists!`, highlight: true }
                    ],
                    filterSummary: 'LOCKOUT ENUMERATED USER',
                    joinedPath: 'Batch POST /login (5 attempts per username)',
                    output: `Scan complete:\nUnknown usernames always stayed on "Invalid username or password".\n"${matched?.candidate}" locked after 5 misses: "Too many incorrect login attempts. Try in 1 minute(s)."`,
                    activeLines: [1, 2, 3, 5],
                    statusCode: '200 OK',
                    companionMood: 'probe',
                    companionMessage: `Spotted! Only "${matched?.candidate}" showed the lockout warning! Now wait 1 minute and test candidate passwords for ${matched?.candidate}.`,
                    extra: { authPanel: { mode: 'attempt-runner', title: 'Account-Lock Enumeration (5× Each)', rows } }
                });
            }

            if (rawUpper.startsWith('RUN:UNLOCK_AND_PASS') || rawUpper.startsWith('RUN:PASS')) {
                const targetUser = (p.raw.split(':')[2] || lab7ActiveUser).trim().toLowerCase();
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_PASSWORDS, (pw) => {
                    const hit = targetUser === lab7ActiveUser && pw === LAB_SECRETS.lab7Pass;
                    return {
                        extra: 'Cooldown elapsed',
                        status: hit ? '302 Found' : '200 OK',
                        snippet: hit ? `Location: /my-account (${targetUser})` : 'Invalid username or password',
                        isMatch: hit,
                        latencyMs: 36
                    };
                });
                const isSolved = Boolean(matched);
                return buildAuthResult({
                    steps: [
                        { label: '1. Simulated Cooldown', value: '+60s elapsed → account lock cleared', highlight: true },
                        { label: '2. Password Match', value: isSolved ? `Matched "${lab7ActiveUser}:${matched.candidate}" → 302 Found` : 'No match', isTarget: isSolved }
                    ],
                    filterSummary: isSolved ? 'UNLOCKED & AUTHENTICATED' : 'NO MATCH',
                    joinedPath: `Batch POST /login (post-cooldown for ${targetUser})`,
                    output: isSolved
                        ? `HTTP/1.1 302 Found\nCooldown expired, then signed in as ${lab7ActiveUser} using "${matched.candidate}"!`
                        : 'No password matched.',
                    activeLines: [1, 4],
                    isTarget: isSolved,
                    statusCode: isSolved ? '302 Found' : '200 OK',
                    companionMood: isSolved ? 'solved' : 'blocked',
                    companionMessage: isSolved ? `Sorted! Cooldown ended and "${matched.candidate}" logged you into ${lab7ActiveUser}!` : 'Find the locking username first.',
                    extra: { authPanel: { mode: 'attempt-runner', title: `Post-Unlock Run (${targetUser})`, rows } }
                });
            }

            const u = (p.params.username || '').toLowerCase();
            const pw = p.params.password || '';
            if (u === lab7ActiveUser && pw === LAB_SECRETS.lab7Pass) {
                return buildAuthResult({
                    steps: [{ label: '1. Sign-In', value: `${lab7ActiveUser} authenticated`, isTarget: true }],
                    filterSummary: 'AUTHENTICATED',
                    joinedPath: 'POST /login',
                    output: `HTTP/1.1 302 Found\nLocation: /my-account?id=${lab7ActiveUser}`,
                    activeLines: [1, 4],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: `Signed in as ${lab7ActiveUser}!`
                });
            }

            return buildAuthResult({
                steps: [{ label: '1. Guide', value: 'Use RUN:LOCK_SCAN then RUN:UNLOCK_AND_PASS:carlos', highlight: false }],
                filterSummary: 'ACCOUNT LOCK SIMULATION',
                joinedPath: `POST /login (${u || 'carlos'})`,
                output: 'Try RUN:LOCK_SCAN to watch which candidate username triggers the account lock warning.',
                activeLines: [1, 2, 4, 5, 6],
                statusCode: '200 OK',
                companionMood: 'briefing',
                companionMessage: 'Run RUN:LOCK_SCAN in the Attempt Runner to probe which username actually locks after 5 tries!'
            });
        },
        quizPool: [
            {
                question: 'Why does showing "Too many incorrect attempts" only on real usernames leak account existence?',
                options: [
                    'Because unknown names cannot actually lock, so repeating failed logins triggers a different reply solely for real accounts',
                    'Because locked users expose their hashed passwords',
                    'Because HTTP 302 reveals the database version'
                ],
                correctIndex: 0,
                explanation: 'Only existing records accumulate lock counters, turning account-lock feedback into a username oracle.'
            },
            {
                question: 'Notice some account-lock systems skip locking if the password field is empty (or treat empty vs wrong differently). What general rule prevents lock oracles?',
                options: [
                    'Never reveal different text, status, or lock state directly to unauthenticated callers; combine CAPTCHA/progressive delays or generic replies',
                    'Print the exact seconds left only when the username exists',
                    'Send lockout warnings inside JSON comments'
                ],
                correctIndex: 0,
                explanation: 'Avoiding observable account-specific error differences prevents lockout logic from enumerating accounts.'
            },
            {
                question: 'What is an unwanted side effect of per-account hard lockouts against a known username?',
                options: [
                    'An attacker can intentionally lock out legitimate customers (Denial of Service) by submitting wrong guesses repeatedly',
                    'It doubles the speed of SHA-256 hashing',
                    'It forces browsers to forget cookies on other websites'
                ],
                correctIndex: 0,
                explanation: 'Pure account locking creates a lockout DoS risk against known users unless balanced with IP/device rate limiting or CAPTCHAs.'
            },
            {
                question: 'After enumerating a valid user via lockouts, why do labs require waiting for the timer or testing carefully?',
                options: [
                    'While locked, even the correct password is temporarily rejected until the cooldown clears',
                    'Wait timers randomly change the user\'s password',
                    'Lockouts erase the user from the database'
                ],
                correctIndex: 0,
                explanation: 'A locked account rejects valid credentials until the lock timer expires.'
            }
        ]
    },

    // =========================================================================
    // LAB 08: Broken brute-force protection, multiple credentials per request (PRACTITIONER)
    // =========================================================================
    {
        id: 'lab-8',
        number: '08',
        level: 'PRACTITIONER',
        title: 'Broken brute-force protection, multiple credentials per request',
        wsaUrl: 'https://portswigger.net/web-security/authentication/password-based/lab-broken-brute-force-protection-multiple-credentials-per-request',
        httpMethod: 'POST',
        endpointPrefix: '/login (JSON)  →  ',
        filterBadge: 'REQUEST EDITOR · JSON ARRAY',
        authMode: 'request-editor',
        backendFile: 'json_login_api.js',
        storyChapter: 'Act II · Chapter 08: Launching the Mobile App JSON API',
        storyTitle: 'One HTTP Envelope, Multiple Password Checks',
        objective: 'Bypass the 3-request rate limiter on Bean Counter Cafe\'s mobile JSON login API to test all 10 candidate passwords for carlos.',
        sandboxGoal: 'Test candidate passwords within the 3-request limit',
        conceptTitle: 'HTML Forms vs. Structured JSON Requests & Arrays',
        conceptIntro: 'Classic browser forms join pairs with <code>=</code> and <code>&amp;</code> (where every key holds text). Modern mobile and single-page apps send <strong>JSON</strong> objects (`Content-Type: application/json`), where a single key can hold either a string (<code>"abc"</code>) OR a typed JSON list/array (<code>["abc", "def"]</code>).',
        customWorkbench: StoreLoginEnumerationWorkbench,
        workbenchMode: 'json-array',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        getChallengeTarget: () => ({
            user: 'carlos',
            pass: LAB_SECRETS.lab8Pass,
            users: ['carlos'],
            wordlist: CANDIDATE_PASSWORDS
        }),
        storyBridge: 'Seeing Lab 7\'s lockouts leak account names, the team turned toward their new Mobile JSON Login API capped at 3 HTTP requests per IP! Let\'s see whether stuffing multiple guesses inside a JSON list `[...]` still slips past a per-request counter.',
        defenderReaction: 'Dev Log (Ch 08): "We cap callers to 3 HTTP requests per minute—nobody can try 10 passwords in 3 calls!"',
        companionDialogue: {
            briefing: 'Probe #1 tests one JSON string per call and runs right toward the 3-request cap. Inspect how JSON supports lists `[...]` cleanly and watch how the backend loops over `req.body.password`!',
            solved: 'Clever! Wrapping all 10 candidate strings inside a JSON array checked every guess inside ONE HTTP POST before the rate limiter reached 2!',
            blocked: 'Single password strings burn through the 3-request limit cleanly. How does JSON represent multiple candidates inside one value?'
        },
        vulnerabilitySummary: 'The middleware rate-limits per HTTP request (max 3), while the login handler runs Array.isArray(req.body.password) ? candidates.some(...) — verifying an entire list in 1 HTTP request.',
        labAnalogy: 'A bouncer enforcing "Only 3 envelopes through the slot", without noticing someone stuffed all 10 guesses into Envelope #1.',
        bullets: [
            'JSON endpoints accept typed values: replace a string <code>"..."</code> with a list <code>["...", "..."]</code>.',
            'Include all 10 candidate passwords from <code>CANDIDATE_PASSWORDS</code> (e.g. <code>["123456","password","espresso","qwerty","roast2026","letmein","montoya","superman","hunter2","welcome1"]</code>) in one POST body.',
            'One HTTP hit = 10 password checks.'
        ],
        scene: authLab8MultiCredJsonScene,
        sceneCue: 'how changing "password": "guess" into "password": ["g1", "g2", ...] lets one HTTP request test the whole batch.',
        hints: [
            'Check Probe #1: single JSON password string fails with HTTP 200 (1 of 3 HTTP requests allowed).',
            'Change "password" from a quoted string into a JSON array [...] containing multiple guesses.',
            'Send {"username":"carlos","password":["123456","password","espresso","qwerty","roast2026","letmein","montoya","superman","hunter2","welcome1"]}.'
        ],
        hint: 'Pass all candidate passwords as a JSON array in {"username":"carlos","password":[...]} inside a single POST /login.',
        probes: [
            { label: 'Single JSON String', value: '{"username": "carlos", "password": "espresso"}' },
            { label: '2-Item Array Test', value: '{"username": "carlos", "password": ["123456", "espresso"]}' }
        ],
        codeLines: [
            { num: 1, code: 'if (httpRequestsFromIp >= 3) return res.status(403).send("Rate limit");', active: true },
            { num: 2, code: 'const user = db.find(req.body.username);', active: true },
            { num: 3, code: 'const list = [].concat(req.body.password); // Turns string OR array into list!', active: true },
            { num: 4, code: 'if (list.some(p => verify(user, p))) return res.redirect("/my-account");', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            if (!p.json) {
                return buildAuthResult({
                    steps: [{ label: '1. JSON Parse', value: 'Body must be valid JSON like {"username":"carlos","password":"..."}', status: 'blocked' }],
                    filterSummary: 'INVALID JSON SYNTAX',
                    joinedPath: 'POST /login (application/json)',
                    output: 'HTTP/1.1 400 Bad Request\nSyntaxError: Unexpected token in JSON body.',
                    activeLines: [1],
                    blocked: true,
                    statusCode: '400 Bad Request',
                    companionMood: 'blocked',
                    companionMessage: 'Send valid JSON with double quotes, e.g. {"username":"carlos","password":["123456","qwerty",...]}.',
                    extra: { authPanel: { mode: 'request-editor' } }
                });
            }

            const u = String(p.json.username || '').toLowerCase();
            const pwField = p.json.password;
            const list = Array.isArray(pwField) ? pwField.map(String) : [String(pwField || '')];
            const matchedPw = u === 'carlos' ? list.find(x => x === LAB_SECRETS.lab8Pass) : null;

            if (matchedPw) {
                return buildAuthResult({
                    steps: [
                        { label: '1. HTTP Request Count', value: '1 HTTP request consumed (below 3-request limit)', highlight: true },
                        { label: '2. JSON Array Loop', value: `Checked ${list.length} password(s) inside req.body.password`, highlight: true },
                        { label: '3. Matched Entry', value: `Found "${matchedPw}" → 302 /my-account!`, isTarget: true }
                    ],
                    filterSummary: `ARRAY MATCH (${list.length} IN 1 REQ)`,
                    joinedPath: `POST /login (JSON array × ${list.length})`,
                    output: `HTTP/1.1 302 Found\nLocation: /my-account?id=carlos\nSet-Cookie: session=cafe_carlos_08\n\n[Evaluated ${list.length} password(s) inside ONE HTTP request; matched "${matchedPw}"]`,
                    activeLines: [1, 2, 3, 4],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: `All ${list.length} guesses ran inside ONE HTTP request and "${matchedPw}" unlocked carlos!`,
                    extra: { authPanel: { mode: 'request-editor' } }
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Request Counted', value: '1 HTTP hit recorded against limit', highlight: false },
                    { label: '2. Candidates Tested', value: `Tested ${list.length} password(s): [${list.join(', ')}] — none matched`, status: 'blocked' }
                ],
                filterSummary: `TESTED ${list.length} IN 1 REQ`,
                joinedPath: `POST /login (${list.length} item${list.length > 1 ? 's' : ''})`,
                output: `HTTP/1.1 200 OK\nInvalid username or password.\n[Checked ${list.length} candidate(s) in 1 request. Include all 10 from CANDIDATE_PASSWORDS!]`,
                activeLines: [1, 2, 3, 4],
                statusCode: '200 OK',
                companionMood: 'probe',
                companionMessage: list.length > 1
                    ? `Nice! The server actually looped over all ${list.length} items inside that JSON array! Include the rest of the 10-password list ("123456", "password", "espresso", "qwerty", "roast2026", "letmein", "montoya", "superman", "hunter2", "welcome1").`
                    : 'Only 1 password string was sent. Wrap multiple candidates inside a JSON array [...] for "password"!',
                extra: { authPanel: { mode: 'request-editor' } }
            });
        },
        quizPool: [
            {
                question: 'Why did sending an array of passwords in one JSON request bypass the HTTP rate limiter?',
                options: [
                    'Rate limiting counted HTTP requests (1) while the login handler unpacked and checked every item inside req.body.password',
                    'JSON requests are exempt from HTTPS encryption',
                    'Arrays automatically sort passwords alphabetically'
                ],
                correctIndex: 0,
                explanation: 'Counting HTTP requests fails whenever an endpoint accepts a list of credentials per request.'
            },
            {
                question: 'How should a JSON login endpoint validate req.body.password?',
                options: [
                    'Strictly assert typeof req.body.password === "string" (rejecting arrays/objects with 400) AND count every credential check',
                    'Allow up to 50 passwords inside one JSON array',
                    'Disable POST requests on /login'
                ],
                correctIndex: 0,
                explanation: 'Strict schema type checks ensure unexpected arrays never multiply verification attempts per HTTP hit.'
            },
            {
                question: 'Which JavaScript anti-pattern often causes endpoints to accept both strings and arrays unexpectedly?',
                options: [
                    '[].concat(req.body.password) or passing untyped JSON fields directly into helpers like $in',
                    'Using JSON.stringify() on outputs',
                    'Setting Content-Type: application/json'
                ],
                correctIndex: 0,
                explanation: 'Loose array coercion or unvalidated object shapes let arrays sneak past string expectations.'
            },
            {
                question: 'Wait—after you check 10 guesses in 1 request and get "302 Found", why do you still need to inspect which guess matched or log in next?',
                options: [
                    'If 302 Already issues the session cookie for carlos, you can open carlos\'s account directly!',
                    'JSON responses never set cookies',
                    'You must resubmit each password individually in GET'
                ],
                correctIndex: 0,
                explanation: 'Once a match in the batch returns 302 + a valid session cookie, the login itself already succeeded.'
            }
        ]
    },

    // =========================================================================
    // LAB 09: 2FA broken logic (PRACTITIONER)
    // =========================================================================
    {
        id: 'lab-9',
        number: '09',
        level: 'PRACTITIONER',
        title: '2FA broken logic',
        wsaUrl: 'https://portswigger.net/web-security/authentication/multi-factor/lab-2fa-broken-logic',
        httpMethod: 'POST',
        endpointPrefix: '/login2  →  ',
        filterBadge: 'REQUEST EDITOR · COOKIE TRUST',
        authMode: 'request-editor',
        backendFile: 'verify_2fa_cookie.php',
        storyChapter: 'Act III · Chapter 09: Enforcing Step 2, Trusting the Cookie',
        storyTitle: 'Client-Controlled Identity Inside /login2',
        objective: 'Using only your own account credentials (wiener:peter), bypass Step-2 verification logic to unlock carlos\'s /my-account page without knowing carlos\'s password.',
        sandboxGoal: 'Pass /login2 verification for carlos without carlos\'s password',
        conceptTitle: 'Client Cookies Inside Multi-Step Workflows',
        conceptIntro: 'Because HTTP requests are stateless, websites sometimes pass context between login Step 1 and Step 2 using cookies. Yet anything stored in a plain client cookie travels from the user\'s browser—so any visitor can edit cookie values before hitting `/login2`.',
        customWorkbench: TwoFactorStoreWorkbench,
        workbenchMode: 'cookie-verify',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        storyBridge: 'Nice array play in Lab 8! Now that mobile rate checks are locked down, let\'s check back on the 2FA gate from Lab 2. The developers fixed `/my-account` so Step 2 is mandatory now—yet look at the plain `verify` cookie sitting right in your browser bar on `/login2`!',
        defenderReaction: 'Dev Log (Ch 09): "/my-account enforces /login2 completion now—nobody gets in without clearing Step 2!"',
        companionDialogue: {
            briefing: 'Test `/login2` as `wiener` first and look closely at the `verify` cookie and rate limiting. What happens if `/login2` receives a different username inside that cookie?',
            solved: 'Unlocked as Carlos! Changing `Cookie: verify=carlos` caused `/login2` to generate and check Carlos\'s OTP while `/login2` had zero attempt limits!',
            blocked: 'Both pieces matter: check which account the `verify` cookie names on `/login2`, then test the 4-digit codes.'
        },
        vulnerabilitySummary: 'GET/POST /login2 determines which user is completing 2FA solely from the client-editable Cookie: verify=<username>, without verifying the user entered a Step-1 password or rate-limiting OTP guesses.',
        labAnalogy: 'A clerk handing you a 4-digit keypad while letting you write whatever customer name you want on the sticky note taped to your clipboard.',
        bullets: [
            'Sign in Step 1 as <code>wiener:peter</code>, then inspect <code>GET /login2</code>: notice <code>Cookie: verify=wiener</code>.',
            'Change the cookie to <code>Cookie: verify=carlos</code> so <code>/login2</code> validates codes against <code>carlos</code>.',
            'With no rate limit on <code>/login2</code>, test <code>mfa-code</code> values (or run <code>RUN:OTP:carlos</code>) until <code>302 Found</code>.'
        ],
        scene: authLab9Broken2faScene,
        sceneCue: 'how changing Cookie: verify=alice to Cookie: verify=bob makes /login2 validate Bob\'s 2FA code.',
        hints: [
            'Try Probe #1 ("/login2" with Cookie: verify=wiener)—notice it checks wiener\'s OTP.',
            'Change Cookie: verify=wiener to Cookie: verify=carlos on /login2!',
            'With Cookie: verify=carlos, run "RUN:OTP:carlos" in the request box (or submit mfa-code=7391 with Cookie: verify=carlos).'
        ],
        hint: 'Set Cookie: verify=carlos on /login2 and test candidate 4-digit mfa-code values (e.g. 7391).',
        probes: [
            { label: '1. /login2 as wiener', value: '/login2 | Cookie: verify=wiener | mfa-code=0000' },
            { label: '2. /login2 verify=carlos (wrong code)', value: '/login2 | Cookie: verify=carlos | mfa-code=0000' }
        ],
        codeLines: [
            { num: 1, code: '$user = $_COOKIE["verify"];  // BUG: Never bound to Step-1 login!', active: true },
            { num: 2, code: 'if ($_SERVER["REQUEST_METHOD"] === "GET") generate_otp($user);', active: true },
            { num: 3, code: 'if ($_POST["mfa-code"] === get_otp($user)) {', active: true },
            { num: 4, code: '    set_full_session($user); header("Location: /my-account");', active: true },
            { num: 5, code: '}', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawUpper = p.raw.toUpperCase();

            if (rawUpper === 'RUN:OTP:CARLOS' || rawUpper === 'RUN:OTP') {
                const target = p.raw.split(':')[2]?.toLowerCase() || 'carlos';
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_MFA_CODES, (code) => {
                    const hit = target === 'carlos' && code === LAB_SECRETS.lab9Otp;
                    return {
                        extra: `Cookie: verify=${target}`,
                        status: hit ? '302 Found' : '200 OK',
                        snippet: hit ? `Session upgraded → /my-account (${target})` : 'Incorrect security code',
                        isMatch: hit,
                        latencyMs: 26
                    };
                });
                return buildAuthResult({
                    steps: [
                        { label: '1. Target Cookie', value: `Cookie: verify=${target}`, highlight: true },
                        { label: '2. OTP Batch', value: matched ? `Matched code "${matched.candidate}" → 302 /my-account` : 'No code matched', isTarget: Boolean(matched) }
                    ],
                    filterSummary: matched ? '2FA COOKIE & OTP BYPASSED' : 'NO CODE MATCHED',
                    joinedPath: `Batch POST /login2 (Cookie: verify=${target})`,
                    output: matched
                        ? `HTTP/1.1 302 Found\nLocation: /my-account?id=${target}\nCookie: verify=${target} + mfa-code=${matched.candidate} bypassed Step 1 & Step 2!`
                        : 'No OTP matched.',
                    activeLines: [1, 3, 4],
                    isTarget: Boolean(matched),
                    statusCode: matched ? '302 Found' : '200 OK',
                    companionMood: matched ? 'solved' : 'blocked',
                    companionMessage: matched ? `Awesome! Cookie: verify=carlos + OTP ${matched.candidate} unlocked carlos's account without knowing his password!` : 'Verify target user is carlos.',
                    extra: { authPanel: { mode: 'request-editor', title: '10-Code OTP Probe (verify=carlos)', rows } }
                });
            }

            const verifyCookie = (p.cookies.verify || p.params.verify || 'wiener').toLowerCase();
            const code = String(p.params['mfa-code'] || p.params.code || '').trim();

            if (verifyCookie === 'carlos' && code === LAB_SECRETS.lab9Otp) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Cookie Read', value: 'verify=carlos (trusted directly)', highlight: true },
                        { label: '2. OTP Verified', value: `mfa-code=${code} matched carlos's temporary OTP!`, isTarget: true }
                    ],
                    filterSummary: '2FA BYPASSED AS CARLOS',
                    joinedPath: 'POST /login2 (Cookie: verify=carlos)',
                    output: 'HTTP/1.1 302 Found\nLocation: /my-account?id=carlos\nSet-Cookie: session=carlos_full_09',
                    activeLines: [1, 3, 4],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: 'Solved! Trusting Cookie: verify=carlos handed you carlos\'s account once the 4-digit OTP matched!',
                    extra: { authPanel: { mode: 'request-editor' } }
                });
            }

            return buildAuthResult({
                steps: [
                    { label: '1. Cookie Used', value: `verify=${verifyCookie}`, highlight: verifyCookie === 'carlos' },
                    { label: '2. OTP Check', value: code ? `mfa-code=${code} incorrect for ${verifyCookie}` : 'Generated OTP on /login2', status: 'blocked' }
                ],
                filterSummary: verifyCookie === 'carlos' ? 'CARLOS SELECTED (WRONG CODE)' : 'TESTING WIENER',
                joinedPath: `POST /login2 (verify=${verifyCookie})`,
                output: `HTTP/1.1 200 OK\n${code ? `Incorrect security code for ${verifyCookie}.` : `Verification code generated for ${verifyCookie}.`}`,
                activeLines: [1, 2, 3],
                statusCode: '200 OK',
                companionMood: verifyCookie === 'carlos' ? 'probe' : 'briefing',
                companionMessage: verifyCookie === 'carlos'
                    ? 'Good! You aimed /login2 at carlos! Now test all 10 codes by running "RUN:OTP:carlos" or type "Cookie: verify=carlos | mfa-code=7391".'
                    : 'Notice verify=wiener selects your own account! Change Cookie: verify=carlos and try guessing the OTP.',
                extra: { authPanel: { mode: 'request-editor' } }
            });
        },
        quizPool: [
            {
                question: 'Why did changing Cookie: verify=wiener to verify=carlos break 2FA in Lab 09?',
                options: [
                    'Because /login2 relied on an editable client cookie to decide which user\'s MFA code to trigger and log in as',
                    'Because cookies cannot store usernames longer than 6 letters',
                    'Because 4-digit codes always equal 0000'
                ],
                correctIndex: 0,
                explanation: 'Which account is currently mid-2FA must live strictly inside the server-side session record, never in a plain cookie.'
            },
            {
                question: 'Even with verify bound securely on the server, why must /login2 still rate-limit wrong OTP tries?',
                options: [
                    'Without a tight retry limit or auto-logout, a 4-digit code (0000–9999) can easily be brute-forced quickly',
                    'So users never see HTTP 200 OK',
                    'To disable browser cookies'
                ],
                correctIndex: 0,
                explanation: 'There are only 10,000 4-digit combinations; /login2 needs strict wrong-attempt invalidation and rate limiting.'
            },
            {
                question: 'Why could an attacker trigger GET /login2 with Cookie: verify=carlos even without carlos\'s password?',
                options: [
                    'The server never confirmed that the caller held a valid Step-1 pending session for carlos',
                    'POST /login skipped checking passwords for everyone',
                    'MD5 cookies expire after Step 1'
                ],
                correctIndex: 0,
                explanation: 'Step 2 trusted the cookie name blindly with zero proof Step 1 ever ran for carlos.'
            },
            {
                question: 'Where should pending 2FA identity and OTP expiry live cleanly?',
                options: [
                    'Inside an opaque random session ID stored server-side with a short TTL and max-attempt counter',
                    'Inside a hidden HTML form value',
                    'Inside a query parameter on /login2?user=...'
                ],
                correctIndex: 0,
                explanation: 'Server-side session state prevents clients from swapping usernames between Step 1 and Step 2.'
            }
        ]
    },

    // =========================================================================
    // LAB 10: Offline password cracking (PRACTITIONER + Attacker Log + XSS Note)
    // =========================================================================
    {
        id: 'lab-10',
        number: '10',
        level: 'PRACTITIONER',
        title: 'Offline password cracking',
        wsaUrl: 'https://portswigger.net/web-security/authentication/password-based/lab-offline-password-cracking',
        httpMethod: 'HTTP',
        endpointPrefix: '',
        filterBadge: 'REQUEST EDITOR · LOG + MD5 CRACK',
        authMode: 'request-editor',
        hasAttackerLog: true,
        backendFile: 'stay_logged_in.py',
        storyChapter: 'Act III · Chapter 10: Convenience "Stay Logged In" Cookies',
        storyTitle: 'Reversible Base64 & Offline MD5 Cracking',
        objective: 'Inspect the leaked stay-logged-in cookie in the Attacker Server Log, discover carlos\'s password offline, and use it to delete the carlos account.',
        sandboxGoal: 'Crack leaked cookie offline & delete carlos',
        conceptTitle: 'Base64 Encoding vs. One-Way Hashing & Weak Digests (MD5)',
        conceptIntro: 'When customers tick "Stay logged in", websites set a persistent cookie so reopening the browser next morning auto-signs them in. Developers sometimes wrap data in <strong>Base64</strong>—an easily reversible transport format—and fast legacy hashes like <strong>MD5</strong> can be matched locally in milliseconds.',
        conceptSim: Base64VsHashSim,
        conceptSimTitle: 'Try It Yourself: Base64 (Reversible) vs. Cryptographic Hashing (One-Way)',
        conceptSimDesc: 'Type a word or username:digest pair, pack it to Base64, and click "Unpack Base64 Back" to verify that encoding hides nothing.',
        customWorkbench: RecoveryAndCookieWorkbench,
        workbenchMode: 'offline-md5',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        storyBridge: 'Busy morning! Tired of retyping passwords and 2FA daily, regulars begged Bean Counter Cafe for a "Stay logged in" checkbox—and an existing script comment on the cafe blog already delivered a captured cookie to your Collector Log below. Let\'s unpack what\'s inside!',
        defenderReaction: 'Dev Log (Ch 10): "That stay-logged-in cookie is unreadable gibberish—Base64 plus MD5 keeps customer logins safe!"',
        companionDialogue: {
            briefing: 'Open the Attacker Server Log panel below to read what was captured, unpack the cookie format step-by-step, match the hash offline, and trigger deletion!',
            solved: 'Cracked and deleted! Base64 unpacked straight to Carlos\'s MD5 hash, offline matching uncovered "espresso", and the delete succeeded!',
            blocked: 'Check the Attacker Server Log panel first—decode the captured Base64 string to see the username and MD5 hash inside.'
        },
        vulnerabilitySummary: 'The stay-logged-in cookie is Base64(username + ":" + md5(password)) without a random token or secret HMAC. When stolen via a comment script (XSS note), anyone can Base64-decode it and crack the weak MD5 hash offline to delete the account.',
        labAnalogy: 'Locking a VIP stamp inside a clear zip bag ("Base64") stamped with a fast dictionary fingerprint ("MD5")—once someone peeks at the bag, they can match the fingerprint against a menu offline.',
        bullets: [
            'Check the <strong>Attacker Server Log</strong> (populated by the pre-staged comment script—see our upcoming XSS module for how comment injection works).',
            'Decode carlos\'s captured Base64 cookie to reveal <code>carlos:&lt;32-hex MD5&gt;</code>.',
            'Crack that MD5 against candidate passwords offline, then submit <code>/my-account/delete?username=carlos&amp;password=&lt;cracked&gt;</code>.'
        ],
        scene: authLab10OfflineCrackScene,
        sceneCue: 'the three steps: read the stolen Base64 cookie in the Attacker Log, decode it to bob:<md5>, and match the MD5 digest offline.',
        hints: [
            'Inspect the Attacker Server Log panel below: carlos visited the cafe blog and leaked cookie "' + makeStayLoggedInCookie('carlos', LAB_SECRETS.lab10Pass) + '".',
            'Use Probe #1 ("DECODE:' + makeStayLoggedInCookie('carlos', LAB_SECRETS.lab10Pass) + '") or Probe #2 ("CRACK:' + md5Hex(LAB_SECRETS.lab10Pass) + '") to decode Base64 and match the MD5 offline.',
            'Once you see the plain password ("espresso"), send "/my-account/delete | username=carlos&password=espresso" to finish the lab!'
        ],
        hint: 'Decode carlos\'s stay-logged-in cookie from the Attacker Server Log, crack its MD5 hash ("espresso"), then delete carlos.',
        probes: [
            { label: '1. Decode stolen Base64 cookie', value: `DECODE:${makeStayLoggedInCookie('carlos', LAB_SECRETS.lab10Pass)}` },
            { label: '2. Offline MD5 Crack (10 words)', value: `CRACK:${md5Hex(LAB_SECRETS.lab10Pass)}` }
        ],
        codeLines: [
            { num: 1, code: '# Cookie format: base64(username + ":" + md5(password))', active: false, comment: true },
            { num: 2, code: 'cookie = base64_encode(f"{user.name}:{md5(plain_pw)}")', active: true },
            { num: 3, code: 'set_cookie("stay-logged-in", cookie)', active: true },
            { num: 4, code: '# Account deletion checks plain password:', active: false, comment: true },
            { num: 5, code: 'if verify_password("carlos", req.form["password"]): delete("carlos")', active: true }
        ],
        simulate: (rawInput) => {
            const stolenCookie = makeStayLoggedInCookie('carlos', LAB_SECRETS.lab10Pass);
            const targetMd5 = md5Hex(LAB_SECRETS.lab10Pass);
            const attackerLogs = [
                {
                    id: 'log-1',
                    timestamp: '09:42:11',
                    method: 'GET',
                    path: '/log',
                    query: `?c=stay-logged-in=${stolenCookie}`,
                    detail: 'Triggered when carlos opened the blog post (pre-staged comment script — XSS concept)'
                }
            ];

            const p = parseAuthInput(rawInput);
            const rawTrim = p.raw;

            if (/^DECODE:/i.test(rawTrim)) {
                const b64 = rawTrim.slice(7).trim();
                const decoded = fromBase64(b64) || '(invalid Base64)';
                return buildAuthResult({
                    steps: [
                        { label: '1. Base64 Input', value: b64, highlight: false },
                        { label: '2. Decoded Result', value: decoded, highlight: true }
                    ],
                    filterSummary: 'BASE64 DECODED',
                    joinedPath: `Base64.decode("${b64.slice(0, 24)}...")`,
                    output: `Decoded value: "${decoded}"\n\nNotice the format: <username>:<32-hex MD5 digest>!\nNext: crack the MD5 hash offline using CRACK:${decoded.split(':')[1] || targetMd5}.`,
                    activeLines: [1, 2],
                    statusCode: '200 OK',
                    companionMood: 'probe',
                    companionMessage: `Base64 unpacked cleanly to "${decoded}"! Now match that 32-hex MD5 digest offline with CRACK:...`,
                    extra: { authPanel: { mode: 'request-editor', attackerLogs } }
                });
            }

            if (/^CRACK:/i.test(rawTrim)) {
                const hex = rawTrim.slice(6).trim().toLowerCase();
                const hit = CANDIDATE_PASSWORDS.find(w => md5Hex(w) === hex);
                return buildAuthResult({
                    steps: [
                        { label: '1. Target MD5', value: hex, highlight: true },
                        { label: '2. Offline Match', value: hit ? `Found plain password: "${hit}"!` : 'No candidate in 10-word list matched that MD5', highlight: Boolean(hit) }
                    ],
                    filterSummary: hit ? `CRACKED: "${hit}"` : 'NOT IN CANDIDATE LIST',
                    joinedPath: `Offline MD5 Lookup (${hex.slice(0, 12)}...)`,
                    output: hit
                        ? `Offline match found in 1 ms!\nmd5("${hit}") == ${hex}\n\nNow delete carlos by sending:\n/my-account/delete\nusername=carlos&password=${hit}`
                        : 'No candidate matched that hex string—copy the exact 32-char MD5 from DECODE.',
                    activeLines: [1, 2],
                    statusCode: '200 OK',
                    companionMood: hit ? 'probe' : 'blocked',
                    companionMessage: hit
                        ? `Cracked! md5("${hit}") matched ${hex}! Send "/my-account/delete" with username=carlos&password=${hit} to finish!`
                        : 'Copy the exact 32-char MD5 digest after "carlos:" from the decode step.',
                    extra: { authPanel: { mode: 'request-editor', attackerLogs } }
                });
            }

            const pw = p.params.password || '';
            const u = (p.params.username || '').toLowerCase();
            if ((p.path.includes('delete') || u === 'carlos') && pw === LAB_SECRETS.lab10Pass) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Cookie Cracked', value: `${stolenCookie} → carlos:${LAB_SECRETS.lab10Pass}`, highlight: true },
                        { label: '2. Account Deleted', value: 'POST /my-account/delete accepted plain password → carlos deleted!', isTarget: true }
                    ],
                    filterSummary: 'CARLOS DELETED VIA CRACKED PASS',
                    joinedPath: 'POST /my-account/delete (username=carlos)',
                    output: 'HTTP/1.1 302 Found\nAccount "carlos" permanently deleted!\n[Solved using offline cracked password "espresso"]',
                    activeLines: [5],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: 'Awesome! Decoding Base64 + cracking the fast MD5 digest offline gave you carlos\'s real password and deleted his account!',
                    extra: { authPanel: { mode: 'request-editor', attackerLogs } }
                });
            }

            return buildAuthResult({
                steps: [{ label: '1. Hint', value: 'Check Attacker Server Log, decode cookie, crack MD5, then delete carlos', highlight: false }],
                filterSummary: 'ATTACKER LOG READY',
                joinedPath: p.path || 'Inspecting Attacker Log',
                output: `Captured stolen cookie in Attacker Server Log:\n${stolenCookie}\n\nClick Probe 1 (Decode), then Probe 2 (Crack MD5), then submit /my-account/delete with password=<cracked>.`,
                activeLines: [2, 3],
                statusCode: '200 OK',
                companionMood: 'briefing',
                companionMessage: 'Start with Probe 1 to Base64-decode carlos\'s stolen cookie from the Attacker Server Log!',
                extra: { authPanel: { mode: 'request-editor', attackerLogs } }
            });
        },
        quizPool: [
            {
                question: 'Why did Base64-decoding the stolen cookie immediately expose the MD5 digest?',
                options: [
                    'Base64 has no secret key—any caller can reverse it to read "carlos:<md5>" inside',
                    'MD5 reverses Base64 automatically',
                    'Cookies are always stored as plain text files on /var/www/'
                ],
                correctIndex: 0,
                explanation: 'Encoding only formats text for transport; anyone reading a Base64 cookie can unpack its plain fields immediately.'
            },
            {
                question: 'Even though MD5 is a one-way hash, how were we able to recover "espresso" from it?',
                options: [
                    'We hashed candidate passwords with MD5 offline and compared outputs until the digest matched',
                    'We divided the MD5 number by 2',
                    'We sent X-Forwarded-For to the server'
                ],
                correctIndex: 0,
                explanation: 'Fast unsalted hashes like MD5 can be tested against wordlists offline at enormous speeds.'
            },
            {
                question: 'How should persistent "stay-logged-in" cookies be constructed securely?',
                options: [
                    'Store an unpredictable cryptographically random token (hashed on the server DB) instead of any hash of username/password, plus HttpOnly',
                    'Encode username:sha256(password) in Base64 twice',
                    'Put the plain password inside a cookie'
                ],
                correctIndex: 0,
                explanation: 'Random server-verified tokens leak zero password information even if intercepted, and HttpOnly blocks JS cookie reads.'
            },
            {
                question: 'Why did setting the HttpOnly flag matter here alongside cookie design?',
                options: [
                    'HttpOnly prevents browser JavaScript (document.cookie) from reading the stay-logged-in cookie in the first place',
                    'HttpOnly makes MD5 slower',
                    'HttpOnly disables Base64 decoding'
                ],
                correctIndex: 0,
                explanation: 'HttpOnly blocks client scripts from exfiltrating sensitive session/remember-me cookies.'
            }
        ]
    },

    // =========================================================================
    // LAB 11: Password reset poisoning via middleware (PRACTITIONER + Inbox + Attacker Log)
    // =========================================================================
    {
        id: 'lab-11',
        number: '11',
        level: 'PRACTITIONER',
        title: 'Password reset poisoning via middleware',
        wsaUrl: 'https://portswigger.net/web-security/authentication/other-mechanisms/lab-password-reset-poisoning-via-middleware',
        httpMethod: 'POST',
        endpointPrefix: '/forgot-password',
        filterBadge: 'REQUEST EDITOR · INBOX + LOG',
        authMode: 'request-editor',
        hasInbox: true,
        hasAttackerLog: true,
        backendFile: 'reset_mailer.py',
        storyChapter: 'Act III · Chapter 11: Multi-City Proxies & Poisoned Reset Emails',
        storyTitle: 'Middleware Trusting X-Forwarded-Host on Password Resets',
        objective: 'When triggering a password reset for carlos, cause his emailed recovery token to land in your Attacker Server Log instead of the cafe site, then reset carlos\'s password.',
        sandboxGoal: 'Redirect carlos\'s reset link to Attacker Log & take over',
        conceptTitle: 'How Reverse Middleware Uses Host & X-Forwarded-Host',
        conceptIntro: 'When a brand expands across multiple domains behind routing middleware, the middleware may pass an <code>X-Forwarded-Host</code> header so backend emails automatically know which website domain to put in emailed links (`https://<host>/forgot-password?token=...`).',
        customWorkbench: RecoveryAndCookieWorkbench,
        workbenchMode: 'reset-poison',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        storyBridge: 'After Lab 3 & Lab 10, the cafe bound reset tokens cleanly to each user and began cleaning up the blog. Expanding across new cities, though, their proxy middleware builds password-reset email links directly from `X-Forwarded-Host`—let\'s test where Carlos\'s next reset click lands!',
        defenderReaction: 'Dev Log (Ch 11): "Tokens are tightly bound to usernames now, and reading X-Forwarded-Host makes our templates multi-city ready!"',
        companionDialogue: {
            briefing: 'First try Probe #1 on your own "wiener" account with an `X-Forwarded-Host` header and watch your Inbox link change! Then apply that insight toward carlos.',
            solved: 'Hijacked! Carlos clicked the poisoned email link, leaked "tk_carlos_9120" straight into your Attacker Server Log, and you reset his account!',
            blocked: 'Test how `X-Forwarded-Host` alters the emailed URL on wiener first—once you capture carlos\'s token in the Attacker Log, submit it to reset his password.'
        },
        vulnerabilitySummary: 'The backend builds emailed reset links using req.headers["X-Forwarded-Host"] when present. Submitting username=carlos with X-Forwarded-Host pointing to the attacker log poisons carlos\'s email and captures his valid reset token when he clicks it.',
        labAnalogy: 'Mailing a secret return envelope where a stranger crossed out the company return address and wrote their own P.O. Box in pencil.',
        bullets: [
            'Observe your own <strong>Inbox</strong> after sending <code>X-Forwarded-Host</code> on <code>wiener</code>.',
            'Send <code>username=carlos</code> + <code>X-Forwarded-Host: attacker-log.bean-counter.cafe</code>.',
            'Check the <strong>Attacker Server Log</strong> for <code>tk_carlos_9120</code>, then submit it to reset carlos\'s password.'
        ],
        scene: authLab11ResetPoisonScene,
        sceneCue: 'how adding X-Forwarded-Host causes the server to address Bob\'s reset link to your trap domain so Bob sends you his token.',
        hints: [
            'First try Probe #1 (on wiener) and check the Inbox link: notice the domain changed to X-Forwarded-Host!',
            'Now send Probe #2 ("username=carlos" with "X-Forwarded-Host: attacker-log.bean-counter.cafe"). carlos clicks it and leaks tk_carlos_9120 in your Attacker Server Log!',
            'Submit "temp-forgot-password-token=tk_carlos_9120&new-password-1=espresso&new-password-2=espresso" to reset carlos\'s password!'
        ],
        hint: 'Send username=carlos with X-Forwarded-Host: attacker-log.bean-counter.cafe, grab tk_carlos_9120 from the Attacker Log, and complete the password reset.',
        probes: [
            { label: '1. Test XFF-Host on wiener (Inbox)', value: 'username=wiener | X-Forwarded-Host: attacker-log.bean-counter.cafe' },
            { label: '2. Poison reset for carlos (Log)', value: 'username=carlos | X-Forwarded-Host: attacker-log.bean-counter.cafe' }
        ],
        codeLines: [
            { num: 1, code: 'host = req.headers.get("X-Forwarded-Host") or req.host', active: true },
            { num: 2, code: 'token = create_bound_reset_token(username)  # Token IS bound now!', active: true },
            { num: 3, code: 'link = f"https://{host}/forgot-password?temp-forgot-password-token={token}"', active: true },
            { num: 4, code: 'send_email(username, link)', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const xfh = p.headers['x-forwarded-host'] || '';
            const token = p.params['temp-forgot-password-token'] || p.params.token || '';
            const u = (p.params.username || '').toLowerCase();
            const np1 = p.params['new-password-1'] || p.params.password || '';
            const np2 = p.params['new-password-2'] || np1;

            const carlosLog = {
                id: 'log-11',
                timestamp: '09:48:03',
                method: 'GET',
                path: '/forgot-password',
                query: '?temp-forgot-password-token=tk_carlos_9120',
                detail: `carlos clicked poisoned email link targeting ${xfh || 'attacker-log.bean-counter.cafe'}`
            };

            if (token) {
                if (token === 'tk_carlos_9120' && np1 && np1 === np2) {
                    return buildAuthResult({
                        steps: [
                            { label: '1. Stolen Token', value: 'tk_carlos_9120 verified (belongs to carlos)', highlight: true },
                            { label: '2. Password Reset', value: `carlos's password changed to "${np1}"!`, isTarget: true }
                        ],
                        filterSummary: 'CARLOS PASSWORD OVERWRITTEN',
                        joinedPath: 'POST /forgot-password (token=tk_carlos_9120)',
                        output: `HTTP/1.1 302 Found\nLocation: /login\n\nSuccess! Password updated for carlos using stolen token tk_carlos_9120.`,
                        activeLines: [2],
                        isTarget: true,
                        statusCode: '302 Found',
                        companionMood: 'solved',
                        companionMessage: 'Awesome! Poisoning X-Forwarded-Host stole carlos\'s valid reset token and updated his password cleanly!',
                        extra: { authPanel: { mode: 'request-editor', attackerLogs: [carlosLog] } }
                    });
                }
                return buildAuthResult({
                    steps: [{ label: '1. Token Check', value: 'Token invalid or new passwords mismatch', status: 'blocked' }],
                    filterSummary: 'INVALID TOKEN OR MISMATCH',
                    joinedPath: 'POST /forgot-password (reset)',
                    output: 'HTTP/1.1 400 Bad Request\nNeed stolen token tk_carlos_9120 plus matching new-password-1 & new-password-2.',
                    activeLines: [2],
                    statusCode: '400 Bad Request',
                    companionMood: 'blocked',
                    companionMessage: 'Make sure you use tk_carlos_9120 from the Attacker Server Log and matching new-password-1 & new-password-2.',
                    extra: { authPanel: { mode: 'request-editor', attackerLogs: [carlosLog] } }
                });
            }

            if (u === 'carlos' && xfh) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Middleware Header', value: `Used X-Forwarded-Host: ${xfh}`, highlight: true },
                        { label: '2. Victim Click', value: 'carlos clicked the poisoned email → token tk_carlos_9120 logged!', highlight: true }
                    ],
                    filterSummary: 'TOKEN CAPTURED IN LOG',
                    joinedPath: `POST /forgot-password (username=carlos, XFH=${xfh})`,
                    output: `HTTP/1.1 200 OK\nReset link sent to carlos via https://${xfh}/...\n\n[Attacker Server Log Updated!]\ncarlos clicked the link → temp-forgot-password-token=tk_carlos_9120`,
                    activeLines: [1, 2, 3, 4],
                    statusCode: '200 OK',
                    companionMood: 'probe',
                    companionMessage: 'Got it! Check the Attacker Server Log: tk_carlos_9120 landed! Submit "temp-forgot-password-token=tk_carlos_9120&new-password-1=espresso&new-password-2=espresso" now.',
                    extra: { authPanel: { mode: 'request-editor', attackerLogs: [carlosLog] } }
                });
            }

            if (u === 'wiener') {
                const usedHost = xfh || 'bean-counter.cafe';
                return buildAuthResult({
                    steps: [
                        { label: '1. Link Generated', value: `https://${usedHost}/forgot-password?temp-forgot-password-token=tk_wiener_5512`, highlight: Boolean(xfh) }
                    ],
                    filterSummary: xfh ? 'POISON TEST CONFIRMED' : 'NORMAL RESET EMAIL',
                    joinedPath: `POST /forgot-password (username=wiener)`,
                    output: `HTTP/1.1 200 OK\nCheck wiener's Inbox below—notice link domain is "${usedHost}"!`,
                    activeLines: [1, 2, 3, 4],
                    statusCode: '200 OK',
                    companionMood: xfh ? 'probe' : 'briefing',
                    companionMessage: xfh
                        ? 'See your Inbox link? X-Forwarded-Host rewrote the domain! Now send username=carlos with that same X-Forwarded-Host header.'
                        : 'Add "X-Forwarded-Host: attacker-log.bean-counter.cafe" to see how the generated email URL changes.',
                    extra: {
                        authPanel: {
                            mode: 'request-editor',
                            inboxMessages: [{
                                id: 'inbox-11',
                                to: 'wiener@bean-counter.cafe',
                                subject: 'Bean Counter Cafe — Password Reset',
                                timestamp: 'Just now',
                                link: `https://${usedHost}/forgot-password?temp-forgot-password-token=tk_wiener_5512`,
                                body: 'Notice the domain inside the reset link came directly from the server host calculation.'
                            }]
                        }
                    }
                });
            }

            return buildAuthResult({
                steps: [{ label: '1. Instructions', value: 'Send username=carlos + X-Forwarded-Host header', highlight: false }],
                filterSummary: 'RESET POISONING READY',
                joinedPath: 'POST /forgot-password',
                output: 'Try Probe #1 on wiener to watch the Inbox link get poisoned, then run Probe #2 on carlos.',
                activeLines: [1, 3],
                statusCode: '200 OK',
                companionMood: 'briefing',
                companionMessage: 'Run Probe #1 first to observe your own reset link rewrite, then target carlos!'
            });
        },
        quizPool: [
            {
                question: 'Why did Beat 03\'s fix (binding reset tokens strictly to the target user) NOT stop Beat 11?',
                options: [
                    'Because the server let X-Forwarded-Host dictate the link\'s domain, leaking carlos\'s own genuinely bound token directly to the attacker',
                    'Because carlos disabled his email spam filter',
                    'Because passwords are stored inside URL query strings'
                ],
                correctIndex: 0,
                explanation: 'Binding tokens to users does not stop phishing/leakage if attackers control the domain placed inside the emailed reset link.'
            },
            {
                question: 'How does an attacker discover if X-Forwarded-Host works before attacking another user?',
                options: [
                    'Request a reset for their own accessible test account (wiener) while adding X-Forwarded-Host and inspect the link in their own Inbox',
                    'Send 100 passwords simultaneously in JSON',
                    'Brute-force /login2'
                ],
                correctIndex: 0,
                explanation: 'Testing reset link generation against your own account safely confirms host header injection.'
            },
            {
                question: 'How should a website build domains inside password-reset emails?',
                options: [
                    'Read from a fixed server configuration / allowlisted canonical base URL—never trust client-controllable Host or X-Forwarded-Host headers',
                    'Hash the Host header with MD5',
                    'Move tokens into Base64 cookies'
                ],
                correctIndex: 0,
                explanation: 'Hardcoding or strictly allowlisting the public origin prevents middleware host header poisoning.'
            },
            {
                question: 'Does the victim in Lab 11 need to submit the poisoned form, or merely click the email link?',
                options: [
                    'Merely clicking the poisoned link sends the GET query containing temp-forgot-password-token to the attacker\'s server log',
                    'The victim must manually upload their password hash',
                    'No user interaction is needed at all'
                ],
                correctIndex: 0,
                explanation: 'Clicking the URL in the email transmits the reset token inside the query string or Referer to the attacker host.'
            }
        ]
    },

    // =========================================================================
    // LAB 12: Brute-forcing a stay-logged-in cookie (PRACTITIONER)
    // =========================================================================
    {
        id: 'lab-12',
        number: '12',
        level: 'PRACTITIONER',
        title: 'Brute-forcing a stay-logged-in cookie',
        wsaUrl: 'https://portswigger.net/web-security/authentication/other-mechanisms/lab-brute-forcing-a-stay-logged-in-cookie',
        httpMethod: 'GET',
        endpointPrefix: '/my-account  [Cookie]  →  ',
        filterBadge: 'ATTEMPT RUNNER · COOKIE FORGE',
        authMode: 'attempt-runner',
        backendFile: 'remember_cookie.rb',
        storyChapter: 'Act III · Chapter 12: Clean Blog, Predictable Cookie Recipe',
        storyTitle: 'Forging stay-logged-in Cookies Without Leaking Them First',
        objective: 'Deduce Bean Counter Cafe\'s stay-logged-in cookie recipe from your own wiener cookie, forge candidate cookies for carlos, and unlock /my-account.',
        sandboxGoal: 'Forge matching stay-logged-in cookie for carlos',
        conceptTitle: 'Predictable Token Recipes & Offline Cookie Generation',
        conceptIntro: 'Safe remember-me cookies contain a cryptographically random token saved in a database table—knowing your own token reveals zero clues about someone else\'s. When a site instead builds the cookie mechanically from public pieces (like username + deterministic hash), inspecting ONE cookie exposes the pattern for every customer.',
        customWorkbench: RecoveryAndCookieWorkbench,
        workbenchMode: 'cookie-forge',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        storyBridge: 'Great work in Lab 11! After Lab 10 and 11, Bean Counter Cafe scrubbed every script off the blog so zero cookies can be stolen anymore. Yet they left the exact same `stay-logged-in` cookie recipe untouched—inspect your own `wiener` cookie and test forging one directly!',
        defenderReaction: 'Dev Log (Ch 12): "Zero blog scripts left on the site—nobody can steal carlos\'s stay-logged-in cookie anymore!"',
        companionDialogue: {
            briefing: 'Decode your own `wiener` cookie with Probe #1 first to confirm the exact formula! Next, see how building candidate cookies for carlos lets you test `/my-account` directly.',
            solved: 'Forged cleanly! Generating candidate cookies in `Base64(carlos:md5(word))` form found "letmein" and unlocked Carlos\'s /my-account!',
            blocked: 'Check your own `wiener` cookie pattern first—remember `/my-account` checks `Base64(username + ":" + md5(password))`.'
        },
        vulnerabilitySummary: 'Because stay-logged-in cookies are deterministically derived as Base64(username + ":" + md5(password)) without any random secret salt, attackers can offline-generate candidate cookies for carlos and send them straight to GET /my-account.',
        labAnalogy: 'Realizing every VIP card is just the customer\'s name + MD5 of a common word—no secret stamp—so you print 10 cards yourself until one opens the door.',
        bullets: [
            'Inspect your own <code>wiener</code> cookie to confirm <code>Base64(username + ":" + md5(password))</code>.',
            'Generate <code>Base64("carlos:" + md5(candidate))</code> for each of the 10 candidate passwords.',
            'Send them as <code>Cookie: stay-logged-in=...</code> to <code>GET /my-account</code> until HTTP 200 greets <code>carlos</code>.'
        ],
        scene: authLab12StayCookieBruteScene,
        sceneCue: 'how spotting Base64(user:md5(pw)) on your own cookie lets you generate and test candidate cookies for Bob on /my-account.',
        hints: [
            'Decode wiener\'s cookie (' + makeStayLoggedInCookie('wiener', 'peter') + ') using Probe #1: it decodes to "wiener:" + md5("peter").',
            'Notice there is NO server secret in that recipe—anyone can compute Base64("carlos:" + md5(word)).',
            'Run "RUN:COOKIES:carlos" to test all 10 forged cookies on GET /my-account.'
        ],
        hint: 'Confirm Base64(user:md5(pw)) from wiener\'s cookie, then run RUN:COOKIES:carlos to test forged stay-logged-in cookies on /my-account.',
        probes: [
            { label: '1. Inspect wiener cookie', value: `DECODE:${makeStayLoggedInCookie('wiener', 'peter')}` },
            { label: '2. Forge & Run Cookies (alice)', value: 'RUN:COOKIES:alice' }
        ],
        codeLines: [
            { num: 1, code: 'decoded = Base64.decode64(cookies["stay-logged-in"])', active: true },
            { num: 2, code: 'user_name, digest = decoded.split(":", 2)', active: true },
            { num: 3, code: 'u = User.find_by(username: user_name)', active: true },
            { num: 4, code: 'return u if u && Digest::MD5.hexdigest(u.plain_pw) == digest  # No rate limit!', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawTrim = p.raw;

            if (/^DECODE:/i.test(rawTrim)) {
                const decoded = fromBase64(rawTrim.slice(7).trim()) || '(invalid)';
                return buildAuthResult({
                    steps: [{ label: '1. Cookie Decoded', value: decoded, highlight: true }],
                    filterSummary: 'RECIPE REVEALED',
                    joinedPath: 'Inspect wiener stay-logged-in',
                    output: `Decoded wiener cookie: "${decoded}"\nCompare md5("peter") = ${md5Hex('peter')}\n\nRecipe confirmed: Base64(username + ":" + md5(password))! Now run RUN:COOKIES:carlos.`,
                    activeLines: [1, 2],
                    statusCode: '200 OK',
                    companionMood: 'probe',
                    companionMessage: 'Confirmed: Base64(username + ":" + md5(password))! Run RUN:COOKIES:carlos next to brute-force carlos\'s cookie directly on /my-account!'
                });
            }

            if (rawTrim.toUpperCase().startsWith('RUN:COOKIES')) {
                const targetUser = (rawTrim.split(':')[2] || 'carlos').toLowerCase();
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_PASSWORDS, (pw) => {
                    const forged = makeStayLoggedInCookie(targetUser, pw);
                    const hit = targetUser === 'carlos' && pw === LAB_SECRETS.lab12Pass;
                    return {
                        extra: `Cookie: ${forged.slice(0, 16)}…`,
                        status: hit ? '200 OK' : '302 Redirect → /login',
                        snippet: hit ? `Logged in as ${targetUser}! (pw="${pw}")` : 'Cookie invalid',
                        isMatch: hit,
                        latencyMs: 18
                    };
                });
                const isSolved = Boolean(matched);
                return buildAuthResult({
                    steps: [
                        { label: '1. Forged 10 Cookies', value: `Base64("${targetUser}:" + md5(pw)) × 10`, highlight: true },
                        { label: '2. /my-account Check', value: isSolved ? `Cookie for "${matched.candidate}" authenticated carlos!` : 'No match', isTarget: isSolved }
                    ],
                    filterSummary: isSolved ? 'FORGED COOKIE ACCEPTED!' : 'NO COOKIE MATCH',
                    joinedPath: `Batch GET /my-account (${targetUser} forged cookies)`,
                    output: isSolved
                        ? `HTTP/1.1 200 OK\nYour username is: carlos\n\nForged cookie (${makeStayLoggedInCookie('carlos', matched.candidate)}) matched carlos ("${matched.candidate}")!`
                        : 'No forged cookie matched.',
                    activeLines: [1, 2, 3, 4],
                    isTarget: isSolved,
                    statusCode: isSolved ? '200 OK' : '302 Found',
                    companionMood: isSolved ? 'solved' : 'blocked',
                    companionMessage: isSolved ? `Sorted! Generating candidate Base64(carlos:md5(pw)) cookies opened carlos's /my-account with "${matched.candidate}"!` : 'Verify target user is carlos.',
                    extra: { authPanel: { mode: 'attempt-runner', title: `10 Forged Cookie Probes (${targetUser})`, rows } }
                });
            }

            const cookieVal = p.cookies['stay-logged-in'] || p.params['stay-logged-in'] || '';
            if (cookieVal === makeStayLoggedInCookie('carlos', LAB_SECRETS.lab12Pass)) {
                return buildAuthResult({
                    steps: [{ label: '1. Forged Cookie', value: 'Matched carlos!', isTarget: true }],
                    filterSummary: 'COOKIE AUTHENTICATED',
                    joinedPath: 'GET /my-account',
                    output: 'HTTP/1.1 200 OK\nWelcome back, carlos!',
                    activeLines: [1, 2, 3, 4],
                    isTarget: true,
                    statusCode: '200 OK',
                    companionMood: 'solved',
                    companionMessage: 'Forged stay-logged-in cookie accepted!'
                });
            }

            return buildAuthResult({
                steps: [{ label: '1. Guide', value: 'Decode wiener cookie, then run RUN:COOKIES:carlos', highlight: false }],
                filterSummary: 'COOKIE INSPECTOR',
                joinedPath: 'GET /my-account',
                output: 'Run Probe #1 to verify the cookie formula, then Probe #2 (RUN:COOKIES:carlos).',
                activeLines: [1, 2],
                statusCode: '302 Found',
                companionMood: 'briefing',
                companionMessage: 'Check Probe #1 first to inspect wiener\'s stay-logged-in recipe, then test forged cookies for carlos!'
            });
        },
        quizPool: [
            {
                question: 'Why did Beat 12 NOT require an XSS script like Beat 10?',
                options: [
                    'Because any attacker who sees the deterministic formula on their own cookie can forge candidate cookies for carlos directly',
                    'Because Base64 disables browser SameSite checks',
                    'Because MD5 reverses itself when sent in GET headers'
                ],
                correctIndex: 0,
                explanation: 'Predictable/deterministic tokens built solely from public usernames and dictionary password hashes can be forged blindly.'
            },
            {
                question: 'Notice sending Cookie: stay-logged-in to /my-account also bypassed the /login rate limiter. Why?',
                options: [
                    'Auto-login middleware ran on every page load without sharing /login\'s failed-attempt counter',
                    '/my-account runs faster HTTP',
                    'Browsers skip cookies when /login is locked'
                ],
                correctIndex: 0,
                explanation: 'Secondary login entry points (remember-me cookies, password reset, mobile APIs) often omit rate limiting enforced only on /login.'
            },
            {
                question: 'What happens if you Base64-encode "carlos:letmein" WITHOUT hashing "letmein" via MD5 first?',
                options: [
                    'The server splits the string, compares it against md5(plain_pw), and rejects it because the hex digest does not match',
                    'The server logs carlos in as admin',
                    'The server hashes Base64 instead'
                ],
                correctIndex: 0,
                explanation: 'Forging requires reproducing the exact server recipe: Base64(username + ":" + md5(password)).'
            },
            {
                question: 'Which design turns remember-me cookies into unforgeable credentials?',
                options: [
                    'Issuing high-entropy random opaque tokens stored hashed in a server remember_tokens table',
                    'Adding a hyphen instead of a colon inside Base64',
                    'Using SHA-1 instead of MD5 without randomness'
                ],
                correctIndex: 0,
                explanation: 'High-entropy CSPRNG tokens cannot be guessed or derived from usernames and passwords.'
            }
        ]
    },

    // =========================================================================
    // LAB 13 (EXPERT): 2FA bypass using a brute-force attack
    // =========================================================================
    {
        id: 'lab-13',
        number: '13',
        level: 'EXPERT',
        title: '2FA bypass using a brute-force attack',
        wsaUrl: 'https://portswigger.net/web-security/authentication/multi-factor/lab-2fa-bypass-using-a-brute-force-attack',
        httpMethod: 'POST',
        endpointPrefix: '/login ↔ /login2  →  ',
        filterBadge: 'EXPERT · AUTO-RELOGIN MFA',
        authMode: 'attempt-runner',
        backendFile: 'strict_mfa_session.py',
        storyChapter: 'Act IV · Chapter 13 (Expert): Two Guesses Per Session Lockdown',
        storyTitle: 'Cycling Fresh Step-1 Logins Around a 2-Guess /login2 Limit',
        objective: 'Holding carlos:montoya while /login2 locks verify server-side and kills your session after 2 wrong codes, overcome the per-session cap to open carlos\'s /my-account.',
        sandboxGoal: 'Test all candidate OTPs around the 2-guess session cap',
        conceptTitle: 'Per-Session Attempts vs. Account-Wide Lockouts (Re-Login Cycles)',
        conceptIntro: 'A security guard that destroys a browser <em>session</em> after two wrong codes sounds strict—yet if Step 1 (`/login`) has no limit on starting fresh sessions and the underlying OTP stays valid across them, an automated loop can reset the counter by simply logging back into Step 1.',
        customWorkbench: TwoFactorStoreWorkbench,
        workbenchMode: 'session-cycle',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        storyBridge: 'Outside security consultants just locked down the shop after Act III! Remember-me cookies are random tokens now, `verify` lives securely on the server, and `/login2` deletes your session after just 2 wrong codes—yet watch what happens when you restart Step 1!',
        defenderReaction: 'Dev Log (Ch 13): "Each /login2 session dies permanently after 2 wrong codes—impossible to test a list of codes!"',
        companionDialogue: {
            briefing: 'Run the single-session attempt first to watch try #3 fail once `/login2` kills your cookie. Notice how Step 1 (`carlos:montoya`) responds when you re-enter Step 1 cleanly!',
            solved: 'Expert breach! Pairing fresh Step-1 logins around batches of 2 OTP tries reached code "6190" cleanly!',
            blocked: 'That single session died after 2 wrong OTP guesses! Think about what happens if your runner starts a fresh Step-1 session before every pair of tries.'
        },
        vulnerabilitySummary: 'The 2FA endpoint limits guesses to 2 attempts per temporary login session before logging out, yet neither locks the user\'s Step-1 login nor rotates/expires the underlying MFA secret cleanly across rapid re-logins—allowing an automated macro/script to re-authenticate Step 1 every 2 guesses.',
        labAnalogy: 'A safe that slams shut after 2 dial tries—yet resets completely the instant you swipe the outer lobby badge again.',
        bullets: [
            'Trying >2 codes on a single <code>/login2</code> session redirects back to <code>/login</code> and invalidates the cookie.',
            'Step 1 (<code>POST /login</code> with <code>carlos:montoya</code>) has no limit on starting new sessions.',
            'Automate cycles: <code>POST /login</code> → <code>GET /login2</code> → test 2 OTPs → repeat until <code>302 /my-account</code>.'
        ],
        scene: authLab13Brute2faCycleScene,
        sceneCue: 'the cycle: Step-1 login → 2 OTP guesses on /login2 → fresh Step-1 login → next 2 OTP guesses until one succeeds.',
        hints: [
            'Run "RUN:SINGLE_SESSION" first: notice tries #1 and #2 fail and kill the session, forcing tries #3–#10 to redirect to /login.',
            'Think like a script: if 1 session allows 2 OTP attempts, what happens if you log back into Step 1 (carlos:montoya) before each pair of guesses?',
            'Run "RUN:AUTO_CYCLE" to watch automated Step-1 relogins deliver every candidate OTP until "6190" hits 302 Found!'
        ],
        hint: 'Pair automated Step-1 logins (POST /login carlos:montoya) with 2 OTP tries per cycle on /login2.',
        probes: [
            { label: 'RUN:SINGLE_SESSION (Stops at #3)', value: 'RUN:SINGLE_SESSION' },
            { label: 'Step 1 only (carlos:montoya)', value: 'username=carlos&password=montoya' }
        ],
        codeLines: [
            { num: 1, code: 'def verify_mfa(session, code):', active: true },
            { num: 2, code: '    if code == get_otp(session.user): return unlock(session)', active: true },
            { num: 3, code: '    session.mfa_fails += 1', active: true },
            { num: 4, code: '    if session.mfa_fails >= 2:', active: true },
            { num: 5, code: '        session.destroy()  # Kills ONLY current session—login still open!', active: true },
            { num: 6, code: '        return redirect("/login")', active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawUpper = p.raw.toUpperCase();

            if (rawUpper === 'RUN:SINGLE_SESSION') {
                const { rows } = evaluateAttemptBatch(CANDIDATE_MFA_CODES, (code, i) => {
                    if (i >= 2) {
                        return { status: '302 /login', snippet: 'Session destroyed after 2 wrong OTPs!', latencyMs: 8, blocked: true };
                    }
                    return { extra: `Attempt ${i + 1}/2`, status: '200 OK', snippet: 'Incorrect security code', latencyMs: 25 };
                });
                return buildAuthResult({
                    steps: [
                        { label: '1. Single Session Limit', value: 'Session killed after 2nd wrong code', status: 'blocked' },
                        { label: '2. Codes #3–#10', value: 'Rejected because session no longer exists', status: 'blocked' }
                    ],
                    filterSummary: 'SESSION KILLED AFTER 2 TRIES',
                    joinedPath: 'POST /login2 (single session)',
                    output: 'Session terminated after 2 wrong codes!\nNow run RUN:AUTO_CYCLE to automatically re-login Step 1 (carlos:montoya) every 2 guesses.',
                    activeLines: [3, 4, 5, 6],
                    blocked: true,
                    statusCode: '302 /login',
                    companionMood: 'blocked',
                    companionMessage: 'Session wiped after 2 tries! Run RUN:AUTO_CYCLE so fresh Step-1 logins keep feeding 2-guess batches!',
                    extra: { authPanel: { mode: 'attempt-runner', title: 'Single Session Run (Terminated)', rows } }
                });
            }

            if (rawUpper === 'RUN:AUTO_CYCLE' || rawUpper === 'RUN:OTP') {
                const rows = [];
                let cycle = 0;
                let stepIdx = 0;
                for (let i = 0; i < CANDIDATE_MFA_CODES.length; i++) {
                    if (i % 2 === 0) {
                        cycle += 1;
                        rows.push({
                            index: ++stepIdx,
                            candidate: `[Cycle ${cycle}] POST /login`,
                            extra: 'Fresh session',
                            status: '302 /login2',
                            bytes: 290,
                            latencyMs: 31,
                            snippet: 'Logged in Step 1 (carlos:montoya)',
                            highlight: false
                        });
                    }
                    const code = CANDIDATE_MFA_CODES[i];
                    const hit = code === LAB_SECRETS.lab13Otp;
                    rows.push({
                        index: ++stepIdx,
                        candidate: `mfa-code=${code}`,
                        extra: hit ? 'MATCH!' : `Try ${(i % 2) + 1}/2`,
                        status: hit ? '302 Found' : '200 OK',
                        bytes: hit ? 312 : 168,
                        latencyMs: 24,
                        snippet: hit ? 'Account unlocked (/my-account)!' : 'Incorrect security code',
                        isMatch: hit
                    });
                    if (hit) break;
                }
                return buildAuthResult({
                    steps: [
                        { label: '1. Macro Strategy', value: `Automated ${cycle} fresh Step-1 logins (2 codes per session)`, highlight: true },
                        { label: '2. Matched Code', value: `Code "${LAB_SECRETS.lab13Otp}" unlocked /my-account!`, isTarget: true }
                    ],
                    filterSummary: 'EXPERT AUTO-RELOGIN SOLVED',
                    joinedPath: 'Macro: POST /login ↔ POST /login2 (2-guess cycles)',
                    output: `HTTP/1.1 302 Found\nLocation: /my-account?id=carlos\n\nCycle #${cycle} hit matching 2FA code "${LAB_SECRETS.lab13Otp}" and unlocked carlos!`,
                    activeLines: [1, 2],
                    isTarget: true,
                    statusCode: '302 Found',
                    companionMood: 'solved',
                    companionMessage: `Expert mastery! On Cycle #${cycle}, fresh Step-1 logins kept the 2-guess window alive until "${LAB_SECRETS.lab13Otp}" hit!`,
                    extra: { authPanel: { mode: 'attempt-runner', title: 'Automated Relogin + 2FA Cycle Log', rows } }
                });
            }

            return buildAuthResult({
                steps: [{ label: '1. Sandbox Guide', value: 'Compare RUN:SINGLE_SESSION vs RUN:AUTO_CYCLE', highlight: false }],
                filterSummary: 'EXPERT 2FA SESSION LIMIT',
                joinedPath: 'POST /login ↔ /login2',
                output: 'Compare RUN:SINGLE_SESSION vs RUN:AUTO_CYCLE (type RUN:AUTO_CYCLE in the input box).',
                activeLines: [3, 4, 5],
                statusCode: '200 OK',
                companionMood: 'briefing',
                companionMessage: 'Try Probe #1 first, then type RUN:AUTO_CYCLE to automate Step-1 re-logins!'
            });
        },
        quizPool: [
            {
                question: 'Why did destroying the session after 2 wrong MFA codes fail to stop an attacker holding carlos\'s Step-1 password?',
                options: [
                    'Because the attacker could automatically replay Step 1 (POST /login) to get a fresh session and 2 more OTP attempts repeatedly',
                    'Because destroyed sessions turn into admin sessions',
                    'Because /login2 accepts arrays in JSON'
                ],
                correctIndex: 0,
                explanation: 'Per-session limits break when an automated loop can mint fresh sessions endlessly via Step 1.'
            },
            {
                question: 'How does an actual secure 2FA flow prevent cross-session MFA brute-forcing?',
                options: [
                    'Rate-limit/lock at the account/token level (or invalidate the OTP after a few wrong tries + apply Step-1 cooldown)',
                    'Keep the exact same OTP valid for 30 days across all sessions',
                    'Store the OTP inside Cookie: verify'
                ],
                correctIndex: 0,
                explanation: 'Failure limits and invalidation must track the account and OTP across sessions, not reset per cookie.'
            },
            {
                question: 'Why do security testers use automated session-handling macros on flows like Lab 13?',
                options: [
                    'When failures log the tester out, each retry needs an automatic login + fresh session cookie before submitting the next pair of guesses',
                    'Because browsers cannot send HTTP POST',
                    'To compute MD5 hashes faster'
                ],
                correctIndex: 0,
                explanation: 'Session-handling macros automate the multi-request dance (login -> extract token/cookie -> attempt) seamlessly.'
            },
            {
                question: 'What is another real-world safeguard that reduces brute-forcing of short MFA codes?',
                options: [
                    'Longer time-based/app TOTP tokens (6–8 digits), single-use challenges per OTP, and exponential backoff per account',
                    'Moving 2FA from POST to GET query parameters',
                    'Adding a trailing period to error strings'
                ],
                correctIndex: 0,
                explanation: 'Combining larger code spaces, short TTLs, and account-wide attempt caps defeats cross-session loops.'
            }
        ]
    },

    // =========================================================================
    // LAB 14 (EXPERT): Password brute-force via a password change
    // =========================================================================
    {
        id: 'lab-14',
        number: '14',
        level: 'EXPERT',
        title: 'Password brute-force via a password change',
        wsaUrl: 'https://portswigger.net/web-security/authentication/other-mechanisms/lab-password-brute-force-via-a-password-change',
        httpMethod: 'POST',
        endpointPrefix: '/my-account/change-password  →  ',
        filterBadge: 'EXPERT · CHANGE-PW ORACLE',
        authMode: 'attempt-runner',
        backendFile: 'change_password.java',
        storyChapter: 'Act IV · Chapter 14 (Grand Finale): The Forgotten Change-Password Form',
        storyTitle: 'Validation Order Oracle Inside /my-account/change-password',
        objective: 'Working from a normal logged-in session as wiener, audit /my-account/change-password to discover carlos\'s true password quietly without altering it, then sign in as carlos.',
        sandboxGoal: 'Uncover carlos\'s password via Change-Password oracle & sign in',
        conceptTitle: 'Validation Check Order Inside Multi-Field Forms',
        conceptIntro: 'Multi-field forms check rules one by one in sequence. On a Change Password screen, verifying the old password <em>first</em> before verifying whether both new-password fields match creates two distinct error replies—letting an auditor test guesses against the old password while ensuring the password never actually saves!',
        conceptSim: ValidationOrderSim,
        conceptSimTitle: 'Try It Yourself: Gate 1 vs. Gate 2 Validation Order',
        conceptSimDesc: 'Keep new-password-1 and new-password-2 unequal, then flip current-password from a wrong word to "espresso" to watch Gate 2 expose the match harmlessly.',
        customWorkbench: ChangePasswordOracleWorkbench,
        workbenchMode: 'change-pw-oracle',
        hideRawRequestBar: true,
        hidePipelineTelemetry: true,
        storyBridge: 'Grand Finale! Bean Counter Cafe\'s main `/login` and `/login2` front doors are finally bulletproof against everything from Labs 01–13. Yet one dusty Profile screen inside `/my-account` (`Change Password`) wasn\'t audited yet—let\'s see what its validation order reveals!',
        defenderReaction: 'Dev Log (Ch 14 Finale): "Main login and 2FA are Fort Knox now! And Change Password only runs for already-signed-in regulars."',
        companionDialogue: {
            briefing: 'Experiment with the Validation Order tester above, then inspect lines 2–5 of the backend code! Keeping the two new-password boxes different lets you test current-password safely across candidates.',
            solved: 'Grand Finale mastered! Gate 2 ("New passwords do not match") confirmed "roast2026" without altering Carlos\'s account, completing all 14 chapters of Bean Counter Cafe!',
            blocked: 'Look carefully at the server code order: Gate 1 tests current-password first, while Gate 2 stops any change when new-password-1 and new-password-2 disagree.'
        },
        vulnerabilitySummary: '/my-account/change-password trusts a client-supplied username parameter, has zero rate limiting, and verifies current-password before verifying new-password-1 === new-password-2—turning mismatching new passwords into a stealthy password oracle.',
        labAnalogy: 'Asking a clerk "Does this key fit Locker #5—also my two new replacement keys look different, right?" If the key fits, the clerk looks at your two keys and complains they don\'t match without changing the lock.',
        bullets: [
            'Sign in as <code>wiener:peter</code> and open <code>POST /my-account/change-password</code>.',
            'Notice the body carries <code>username</code>: set <code>username=carlos</code> and mismatching <code>new-password-1=x&amp;new-password-2=y</code>.',
            'Scan the 10-guess Attempt Runner for the single reply reading <code>"New passwords do not match"</code>!'
        ],
        scene: authLab14ChangePwBruteScene,
        sceneCue: 'why mismatching new passwords return "Current password is incorrect" on misses and "New passwords do not match" on the real password.',
        hints: [
            'Notice in the backend code line 3 vs line 4: current-password is checked BEFORE checking whether new-password-1 === new-password-2.',
            'Keep new-password-1 ("test1") different from new-password-2 ("test2") while sending username=carlos and testing current-password guesses.',
            'Run "RUN:CHGPW:carlos" in the Attempt Runner to see which guess triggers "New passwords do not match" ("roast2026"), completing the finale!'
        ],
        hint: 'Submit username=carlos with mismatching new-password-1 & new-password-2 against candidate current-password values until you see "New passwords do not match".',
        probes: [
            { label: 'Try 1 guess (carlos / espresso)', value: 'username=carlos&current-password=espresso&new-password-1=a&new-password-2=b' },
            { label: 'RUN:CHGPW:alice (demo run)', value: 'RUN:CHGPW:alice' }
        ],
        codeLines: [
            { num: 1, code: 'User target = db.findUser(req.param("username")); // Trusts username!', active: true },
            { num: 2, code: 'if (!verifyPassword(target, req.param("current-password"))) {', active: true },
            { num: 3, code: '    return status(400).body("Current password is incorrect");', active: true },
            { num: 4, code: '}', active: true },
            { num: 5, code: 'if (!req.param("new-password-1").equals(req.param("new-password-2"))) {', active: true },
            { num: 6, code: '    return status(400).body("New passwords do not match"); // Oracle!', active: true },
            { num: 7, code: '} else { target.setPassword(new1); }' , active: true }
        ],
        simulate: (rawInput) => {
            const p = parseAuthInput(rawInput);
            const rawUpper = p.raw.toUpperCase();

            if (rawUpper.startsWith('RUN:CHGPW')) {
                const target = (p.raw.split(':')[2] || 'carlos').trim().toLowerCase();
                const { rows, matched } = evaluateAttemptBatch(CANDIDATE_PASSWORDS, (pw) => {
                    const hit = target === 'carlos' && pw === LAB_SECRETS.lab14Pass;
                    return {
                        extra: 'new1=a, new2=b',
                        status: '400 Bad Request',
                        snippet: hit ? 'New passwords do not match ← ORACLE HIT!' : 'Current password is incorrect',
                        isMatch: hit,
                        latencyMs: 28
                    };
                });
                const isSolved = Boolean(matched);
                return buildAuthResult({
                    steps: [
                        { label: '1. Target Scope', value: `username=${target}, new-password-1="a", new-password-2="b"`, highlight: true },
                        { label: '2. Oracle Response', value: isSolved ? `"${matched.candidate}" flipped error → "New passwords do not match"!` : 'No match', isTarget: isSolved }
                    ],
                    filterSummary: isSolved ? 'EXPERT CHANGE-PW ORACLE SOLVED!' : 'NO MATCH',
                    joinedPath: `Batch POST /my-account/change-password (${target})`,
                    output: isSolved
                        ? `HTTP/1.1 400 Bad Request → "New passwords do not match"\n\nFound carlos's current password: "${matched.candidate}" (without overwriting his account)!\nLogged in as carlos cleanly.`
                        : 'No candidate matched.',
                    activeLines: isSolved ? [1, 2, 5, 6] : [1, 2, 3],
                    isTarget: isSolved,
                    statusCode: isSolved ? '200 OK' : '400 Bad Request',
                    companionMood: isSolved ? 'solved' : 'blocked',
                    companionMessage: isSolved ? `Module Mastery Complete! You uncovered "${matched.candidate}" from the subtle "New passwords do not match" oracle without ever locking or altering carlos!` : 'Run RUN:CHGPW:carlos to scan all 10 candidate current passwords.',
                    extra: { authPanel: { mode: 'attempt-runner', title: '10-Guess Change-Password Oracle Run', rows } }
                });
            }

            const u = (p.params.username || '').toLowerCase();
            const cur = p.params['current-password'] || p.params.password || '';
            const n1 = p.params['new-password-1'] || 'a';
            const n2 = p.params['new-password-2'] || 'b';

            if (u === 'carlos' && cur === LAB_SECRETS.lab14Pass) {
                return buildAuthResult({
                    steps: [
                        { label: '1. Password Verified', value: `current-password="${cur}" matched carlos!`, highlight: true },
                        { label: '2. Mismatch Oracle', value: n1 !== n2 ? '"New passwords do not match" confirmed!' : 'Password changed & confirmed!', isTarget: true }
                    ],
                    filterSummary: 'ORACLE TRIGGERED ON ROAST2026!',
                    joinedPath: 'POST /my-account/change-password (username=carlos)',
                    output: n1 !== n2
                        ? 'HTTP/1.1 400 Bad Request\nNew passwords do not match.\n\n[Confirmed carlos current-password = "roast2026"!]'
                        : 'HTTP/1.1 200 OK\nPassword changed for carlos!',
                    activeLines: [1, 2, 5, 6],
                    isTarget: true,
                    statusCode: '200 OK',
                    companionMood: 'solved',
                    companionMessage: 'Boom! You found carlos\'s password ("roast2026") through the password-change validation order flaw!'
                });
            }

            return buildAuthResult({
                steps: [{ label: '1. Reply', value: 'Current password is incorrect', status: 'blocked' }],
                filterSummary: 'CURRENT PASSWORD WRONG',
                joinedPath: `POST /my-account/change-password (username=${u || 'carlos'})`,
                output: 'HTTP/1.1 400 Bad Request\nCurrent password is incorrect.\n(Tip: Use RUN:CHGPW:carlos in the Attempt Runner to test all 10 passwords with mismatching new1/new2!)',
                activeLines: [1, 2, 3],
                statusCode: '400 Bad Request',
                companionMood: 'probe',
                companionMessage: `"${cur || '(empty)'}" got "Current password is incorrect". Run RUN:CHGPW:carlos to watch all 10 candidates tested!`
            });
        },
        quizPool: [
            {
                question: 'Why did sending mismatching new-password-1 and new-password-2 create a sneaky brute-force oracle?',
                options: [
                    'Because checking current-password first revealed "New passwords do not match" whenever the guess was right, without modifying the user\'s password',
                    'Because mismatching passwords bypass password hashing',
                    'Because Base64 turns mismatching passwords into admin tokens'
                ],
                correctIndex: 0,
                explanation: 'Validation order + lack of rate limiting + trusting username allowed non-destructive offline-style guessing.'
            },
            {
                question: 'What was the PRIMARY broken-access-control bug inside /my-account/change-password?',
                options: [
                    'Allowing a client-submitted "username" parameter instead of strictly updating the currently authenticated session user',
                    'Using Java instead of Python',
                    'Validating whether new1 === new2'
                ],
                correctIndex: 0,
                explanation: 'A user\'s password-change endpoint must NEVER accept a target username from the body—it must derive the user solely from the server session.'
            },
            {
                question: 'What secondary hardening prevents Lab 14 style guessing even on your own session?',
                options: [
                    'Check syntax/matching of new passwords first, return generic failure messages or enforce strict rate limits/session logout after wrong current-password tries',
                    'Remove the current-password check completely',
                    'Use GET instead of POST for password changes'
                ],
                correctIndex: 0,
                explanation: 'Enforcing session-scoped identity, rate-limiting wrong current-password tries, and verifying input matching first prevents abuse.'
            },
            {
                question: 'Across all 14 Bean Counter Cafe labs, what core lesson unites username enumeration, IP resets, 2FA, remember-me cookies, and reset links?',
                options: [
                    'Authentication must be consistent, stateful on the server, rate-limited per account/token, and never trust client-supplied headers, usernames, or reversible encodings',
                    'Any 4-digit code or MD5 cookie is safe as long as you use HTTPS',
                    'Lockouts on /login alone make all other endpoints safe'
                ],
                correctIndex: 0,
                explanation: 'Authentication security fails whenever any single endpoint leaks state, skips verification, or trusts client-controlled inputs.'
            }
        ]
    }
];
