/** Chapter 5 content: definitions, explanations and quick check */
export const chapter = {
    number: 5,
    slug: 'security-headers',
    title: 'Security Headers',
    passMessage: 'Well done! You know how a site uses headers to protect its visitors. Next: what happens inside the browser.',
    sections: {
        '5.1': {
            title: 'What Are Security Headers?',
            definition: 'Security headers are response headers that tell the browser to follow stricter rules for a site.',
            explain: [
                'The server sends them and the browser enforces them. They limit the damage when something else goes wrong, for example when an attacker manages to put a script into a page.',
                'Using several layers, so that one mistake is not enough, is called <strong>defense in depth</strong>. Headers are one layer. They do not replace fixing the code.'
            ],
            terms: [
                ['Defense in depth', 'several layers of protection'],
                ['Enforce', 'to apply a rule; here, the browser does it']
            ],
            deeper: {
                title: 'seeing them yourself',
                text: ['Open any site, press F12, choose the Network tab, reload, and click the first request. The response headers are listed there. Missing security headers often appear in security reports, although a missing header is a weaker defense and not an attack by itself.']
            }
        },
        '5.2': {
            title: 'Content-Security-Policy: Which Scripts May Run',
            definition: 'Content-Security-Policy (CSP) is a header that lists where a page may load scripts, pictures and other content from. The browser refuses anything not on the list.',
            explain: [
                'Without a policy, the browser runs every script it finds in a page, including one an attacker has injected. With <code>script-src \'self\'</code>, only script files from the same origin may run, and scripts written directly in the page are refused.',
                'When a site does need a script in the page, it can give it a <strong>nonce</strong>: a random value, new for every response, that must match the one in the policy.'
            ],
            terms: [
                ['Directive', 'one rule in the policy, such as <code>script-src</code>'],
                ['Inline script', 'a script written in the page itself'],
                ['Nonce', 'a random value used once, which marks a trusted script'],
                ['\'self\'', 'the page\'s own origin']
            ],
            watch: { 'scene-csp': 'the same three scripts, first without a policy and then with one.' },
            idea: { 'csp-sim': 'the browser cannot tell good scripts from bad ones unless the policy says which are allowed.' },
            deeper: {
                title: 'more rules, and weak policies',
                text: ['A policy can control much more than scripts:'],
                list: [
                    '<code>default-src</code>: the fallback for most other kinds of content.',
                    '<code>img-src</code> and <code>style-src</code>: where pictures and styles may come from.',
                    '<code>connect-src</code>: where scripts on the page may send requests.',
                    '<code>frame-ancestors</code>: which sites may show this page inside theirs. It prevents clickjacking and replaces the older <code>X-Frame-Options</code> header.',
                    '<code>\'unsafe-inline\'</code> allows scripts written in the page, which removes most of the protection.',
                    '<code>Content-Security-Policy-Report-Only</code> reports problems without blocking, so sites can test a policy first.'
                ]
            }
        },
        '5.3': {
            title: 'HSTS: Always Use https',
            definition: 'Strict-Transport-Security (HSTS) is a header that tells the browser to use only https for a site for a set time.',
            explain: [
                'Redirecting from http to https leaves a gap: the first http message can be intercepted and changed. In <strong>SSL stripping</strong>, an attacker in the middle keeps the victim on http while talking https to the real site.',
                'Once a browser has seen HSTS, it changes http to https itself before sending anything. It also refuses to continue past certificate warnings for that site.'
            ],
            terms: [
                ['Man in the middle', 'someone between you and the server who can read or change messages'],
                ['SSL stripping', 'keeping a victim on http to read their traffic'],
                ['max-age', 'how many seconds the browser must remember the rule'],
                ['Preload list', 'sites built into browsers as https only']
            ],
            watch: { 'scene-hsts': 'the moment the browser changes the address, before anything leaves the laptop.' },
            idea: { 'hsts-sim': 'only a browser that already knows the rule is protected from the first message.' },
            deeper: {
                title: 'the first visit, and the settings',
                text: ['HSTS cannot protect the very first visit, because the browser has not seen the header yet. The preload list solves this for sites on it. The header is ignored when it arrives over http, since an attacker could have added it.'],
                list: [
                    '<code>max-age=31536000</code>: one year, in seconds.',
                    '<code>includeSubDomains</code>: every subdomain too.',
                    '<code>preload</code>: the site agrees to be on the preload list. It must also be submitted.'
                ]
            }
        },
        '5.4': {
            title: 'File Labels and Link Privacy',
            definition: 'X-Content-Type-Options: nosniff tells the browser to trust the declared file type. Referrer-Policy controls how much of the current address is shared with the next site.',
            explain: [
                'Servers label each file with a <code>Content-Type</code>. Browsers used to guess when the label looked wrong, which is called MIME sniffing. That could turn an uploaded text file into running code. With <strong>nosniff</strong>, a file is used as a script only if its label says it is a script.',
                'When you follow a link, the browser may send a <code>Referer</code> header with the address you came from. If that address holds a secret, such as a password reset key, the other site receives it. <strong>Referrer-Policy</strong> limits what is sent.'
            ],
            terms: [
                ['MIME type', 'the label for a kind of file, such as <code>text/plain</code>'],
                ['MIME sniffing', 'guessing a file\'s type from its contents'],
                ['Referer', 'the header naming the page you came from'],
                ['nosniff', 'the only value X-Content-Type-Options has']
            ],
            idea: {
                'nosniff-sim': 'the label decides, not the contents.',
                'referrer-sim': 'an address can contain secrets, so share as little of it as possible.'
            },
            deeper: {
                title: 'keep secrets out of addresses',
                text: ['Addresses are saved in browser history, in server logs and sometimes in referrers. So secrets do not belong in them, whatever the policy says. If a link must carry a key, make it work once and for a short time.', 'If no policy is set, current browsers use <code>strict-origin-when-cross-origin</code>: the full address within the same origin, only the origin for other sites, and nothing when going from https to http.']
            }
        }
    },
    quiz: [
        {
            question: 'A site sends <code>Content-Security-Policy: script-src \'self\'</code>. An attacker\'s comment contains <code>&lt;script&gt;...&lt;/script&gt;</code>. What happens?',
            options: [
                ['The browser refuses to run it', 'Scripts written in the page are not allowed by this policy.'],
                ['It runs, because the comment is on the site\'s own page', '\'self\' allows script files from the same origin. It does not allow scripts written in the page.'],
                ['The server deletes the comment', 'The browser enforces the policy. The server does not change the comment.']
            ]
        },
        {
            question: 'Why is redirecting http to https not enough without HSTS?',
            options: [
                ['The first http message can be intercepted before the redirect arrives', 'HSTS makes the browser use https before sending anything.'],
                ['Redirects are slower than headers', 'Speed is not the problem. The unprotected first message is.'],
                ['Browsers ignore redirects to https', 'They follow them. An attacker can get in before that happens.']
            ]
        },
        {
            question: 'What does <code>X-Content-Type-Options: nosniff</code> prevent?',
            options: [
                ['A file labeled as text being run as a script', 'The browser must trust the label and not guess.'],
                ['People reading traffic on shared Wi-Fi', 'That is what https is for.'],
                ['Other sites showing your page inside theirs', 'That is what frame-ancestors is for.']
            ]
        },
        {
            question: 'A page at <code>https://clinic.example/results?key=z9q</code> uses <code>strict-origin-when-cross-origin</code>. You follow a link to another https site. What does that site learn?',
            options: [
                ['Only <code>https://clinic.example/</code>', 'The path and the key are left out.'],
                ['The full address, including the key', 'That would happen with unsafe-url.'],
                ['Nothing at all', 'That would happen with no-referrer.']
            ]
        }
    ]
};
