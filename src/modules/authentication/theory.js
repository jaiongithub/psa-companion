/**
 * Authentication Learning Page Content:
 * 4 focused, beginner-first sections + 8-question pool picking strictly 2 questions (quizCount: 2).
 * Strictly background knowledge only—zero exploits, bypasses, or lab spoilers.
 */
export const chapter = {
    slug: 'authentication-background',
    title: 'What Is Authentication?',
    quizCount: 2,
    passMessage: 'Spot on! You cleared both questions—you are ready to follow Bean Counter Cafe\'s story inside the 14 interactive labs.',
    sections: {
        '1': {
            title: 'What Is Authentication?',
            definition: 'Authentication is the process of verifying who a user really is before an application gives them access to their personal account.',
            explain: [
                'Whenever you open an app or website and sign in, the system needs to know you are truly the owner of that account and not someone else typing your name. Confirming your identity like this is <strong>authentication</strong>. For example, when Maya opens <code>bean-counter.cafe</code> in the morning and signs in as <code>maya</code>, the cafe checks her secret credentials before opening her loyalty balance.',
                '<strong>Everyday Analogy: Checking into a Neighborhood Club.</strong> Think of walking up to a club front desk for the first time that day. The host checks your membership card once to confirm you are really Maya, then snaps a stamped wristband onto your wrist. Every time you walk up to the coffee bar later that day, showing the wristband proves it is still you without starting over.'
            ],
            terms: [
                ['Authentication', 'proving that you really are the person you claim to be'],
                ['Credentials', 'the secret or proof you hand the site to confirm your identity'],
                ['Session pass', 'a temporary token (cookie) handed back after login so later clicks stay signed in']
            ],
            watch: { 'scene-intro': 'Maya checking in once at the Bean Counter front desk, receiving a stamped wrist badge, and reusing that pass cleanly inside the cafe.' },
            deeper: {
                title: 'why check identity once instead of every click?',
                text: [
                    'Because HTTP requests are naturally stateless, a website forgets each page load as soon as it finishes sending the HTML.',
                    'Instead of making Maya retype her password on every single click, authentication happens once at login and issues a session cookie for the rest of her visit.'
                ]
            }
        },
        '2': {
            title: 'Three Main Types of Authentication',
            definition: 'Every login system checks who you are using one or more of three universal proof factors: something you know, something you have, or something you are or do.',
            explain: [
                'Security designers group every possible way of proving your identity into three clean families:',
                '<strong>1. Something you know (Knowledge factors):</strong> a secret stored in your memory—such as your password, PIN, or answer to a security question.<br><strong>2. Something you have (Possession factors):</strong> a physical object you carry—such as your mobile phone receiving a one-time code or a hardware USB security token.<br><strong>3. Something you are or do (Inherence factors):</strong> your physical traits or behavioral habits—such as a fingerprint scan, facial recognition, or your unique typing rhythm.'
            ],
            terms: [
                ['Knowledge factor', 'something you know (password, PIN, security question)'],
                ['Possession factor', 'something you physically carry (phone app, SMS device, hardware key)'],
                ['Inherence factor', 'something you are or do (biometrics like fingerprints, or behavior patterns)']
            ],
            idea: { 'factors-window': 'switch the same Bean Counter Cafe window across Knowledge, Possession, and Inherence—watch the same story unfold while only what Maya provides changes.' },
            deeper: {
                title: 'mixing factors together',
                text: [
                    'A regular login uses just one factor (usually a password). Stronger logins combine two different types—for instance a password (what you know) plus a phone code (what you have).'
                ]
            }
        },
        '3': {
            title: 'Authentication vs. Authorization (Clearing Up the Confusion)',
            definition: 'Authentication answers "Who are you?", while Authorization answers "What are you allowed to do?"—proving your name never automatically gives you admin rights.',
            explain: [
                'In everyday conversation people often blur both words together into "having access", which is why beginners mix them up. Being <strong>authenticated</strong> only means the website recognizes your identity. <strong>Authorization</strong> is a separate question checked right after: does this known person have permission to touch this specific resource?',
                '<strong>Clear Example:</strong> Maya signs into Bean Counter Cafe with the right password, so <strong>authentication succeeds</strong>—the server knows she is <code>maya</code>. Because she is logged in, authorization lets her view her own coffee points (<code>200 OK</code>). Yet if she clicks the Manager Cash Register link, authorization blocks her (<code>403 Forbidden</code>): the site knows who she is, and her customer role may not touch store finances.'
            ],
            terms: [
                ['Authentication', 'confirms identity ("Yes, you are Maya")'],
                ['Authorization', 'enforces permissions ("Customers may view points, not open the cash drawer")'],
                ['<code>403 Forbidden</code>', 'reply when the server knows who you are, yet blocks that specific action']
            ],
            watch: { 'scene-vs': 'the repeating side-by-side comparison: Left confirms Maya\'s identity, while Right opens Maya\'s rewards yet locks the Manager Register.' }
        },
        '4': {
            title: 'The Coffee Shop Story: How Sites Remember Users',
            definition: 'Bean Counter Cafe combines classic passwords, multi-factor checkpoints, persistent "stay logged in" tokens, and email recovery links to keep regulars remembered safely.',
            explain: [
                'When Maya walks into Bean Counter Cafe all week long, different parts of the site remember her through the mechanisms covered in PortSwigger Web Security Academy:',
                '<strong>Passwords (Password-Based Login):</strong> Maya submits her username and password once at <code>POST /login</code>; the server checks a one-way password hash and grants a short session cookie.<br><strong>Multi-Factor Authentication (2FA / MFA):</strong> Right after her password passes, the cafe pauses on a second checkpoint asking for a temporary code from her mobile phone.<br><strong>Other PSA Mechanisms Briefly:</strong> Ticking <em>"Stay logged in"</em> saves a long-lived persistent cookie so reopening her browser next morning remembers her automatically; <em>Password Reset</em> emails a one-time recovery link if she forgets her password; and single sign-on / hardware keys let trusted tokens speak for her without sending passwords at all.'
            ],
            terms: [
                ['Password-based auth', 'verifying a secret password digest to issue a browser session'],
                ['Multi-factor (2FA)', 'combining two separate factor types (e.g. password + mobile device code)'],
                ['Stay-logged-in cookie', 'a persistent token remembering returning regulars across browser restarts'],
                ['Password reset flow', 'verifying ownership of a customer\'s email via a one-time reset link']
            ],
            idea: { 'sim-coffee-shop': 'switch across Passwords, 2FA, Stay Logged In, and Reset links inside Bean Counter Cafe—and click Close Browser Tonight to watch what survives until Tuesday morning.' }
        }
    },
    quiz: [
        {
            question: 'What question does Authentication specifically answer when Maya visits Bean Counter Cafe?',
            options: [
                ['Who are you—verifying that the visitor really owns Maya\'s identity before granting a session', 'Right: authentication proves who the user is before anything else runs.'],
                ['Which menu discounts all customers are allowed to edit', 'Deciding permissions is authorization, not identity verification.'],
                ['What font color the navigation bar should display', 'Styling is purely visual presentation.'],
                ['Whether the customer\'s laptop battery is fully charged', 'Hardware telemetry is unrelated to identity.']
            ]
        },
        {
            question: 'In the neighborhood club analogy, what matches a website\'s temporary session cookie after logging in?',
            options: [
                ['The stamped wrist badge handed back at check-in so later counters recognize you without rechecking photo ID', 'Right: showing the temporary badge saves you from presenting login secrets on every single page.'],
                ['Writing your secret password in marker on the front cafe window', 'Passwords must never be exposed publicly.'],
                ['Deleting every customer from the membership list after lunch', 'Membership records must stay intact.'],
                ['Changing the cafe street address every morning', 'Addresses identify locations, not active user sessions.']
            ]
        },
        {
            question: 'Which option is an example of a "possession factor" (something you have)?',
            options: [
                ['A mobile phone receiving a temporary verification code or a physical USB security token', 'Right: phones and hardware tokens are physical objects in your possession.'],
                ['Remembering your mother\'s maiden name', 'A secret stored in memory is a knowledge factor.'],
                ['Your fingerprint scan on a touch sensor', 'Biometrics like fingerprints are inherence factors.'],
                ['Typing a strong 14-character passphrase from memory', 'A memorized passphrase is a knowledge factor.']
            ]
        },
        {
            question: 'Which option correctly describes an "inherence factor" (something you are or do)?',
            options: [
                ['A biometric trait (fingerprint or face scan) or behavioral pattern like typing rhythm', 'Right: inherence reflects unique traits of who you are or how you physically act.'],
                ['A written recovery code printed on paper', 'A physical slip or device you carry is a possession factor.'],
                ['A favorite childhood pet\'s name used as a security answer', 'Memorized facts are knowledge factors.'],
                ['A browser bookmark to the login page', 'Bookmarks are simple saved URLs, not identity factors.']
            ]
        },
        {
            question: 'Maya signs in cleanly as a customer, yet is blocked from opening the Manager Cash Register page. Which step succeeded and which blocked her?',
            options: [
                ['Authentication succeeded (the site confirmed she is Maya), while Authorization blocked access to the manager-only page', 'Right: proving who you are (authentication) does not grant manager permissions (authorization).'],
                ['Both authentication and authorization failed because customers cannot sign in', 'Maya signed in cleanly; only the manager permission check stopped her.'],
                ['Authorization succeeded first, then authentication logged her out randomly', 'Authentication identifies Maya first; authorization enforces what her customer role may open.'],
                ['Cookies cannot carry customer names at all', 'Session cookies map cleanly to Maya\'s account on the server.']
            ]
        },
        {
            question: 'Why does Multi-Factor Authentication (2FA / MFA) add stronger confidence than a plain password alone?',
            options: [
                ['It requires at least two different proof types (for example, something you know PLUS something you have)', 'Right: even if someone learns your password, they still lack your physical phone or token.'],
                ['It asks you to type the exact same password twice in two boxes', 'Typing the same knowledge secret twice is still only one factor.'],
                ['It skips checking whether the user exists on the server', '2FA strictly strengthens account identity checks.'],
                ['It deletes session cookies every two seconds', '2FA adds a second checkpoint rather than deleting sessions mid-visit.']
            ]
        },
        {
            question: 'In the Bean Counter Cafe story, why does ticking "Stay logged in" keep Maya remembered on Tuesday morning after closing her browser?',
            options: [
                ['It stores a persistent token on disk across browser restarts instead of a short-lived cookie erased on quit', 'Right: persistent cookies survive closing the browser overnight while session cookies vanish.'],
                ['It disables the cafe\'s password hashing forever', 'Hashing remains unchanged on the server.'],
                ['It automatically makes every visitor a store manager', 'Stay-logged-in keeps your own identity; it never promotes permissions.'],
                ['It sends Maya\'s password openly inside every future URL', 'Cookies carry tokens inside headers, never passwords in URLs.']
            ]
        },
        {
            question: 'When Maya clicks "Forgot Password" at Bean Counter Cafe, how does the site confirm she should be allowed to set a new password?',
            options: [
                ['By emailing a temporary one-time reset token link to the address on her account record', 'Right: clicking the delivered link demonstrates control over Maya\'s registered email inbox.'],
                ['By letting any stranger click "Reset Admin" with zero verification', 'Recovery flows rely on inbox-delivered verification tokens.'],
                ['By printing her old hashed password on the public home page', 'Hashed digests are one-way and are never shown publicly.'],
                ['By asking for her laptop\'s screen brightness percentage', 'Hardware settings cannot verify account ownership.']
            ]
        }
    ]
};
