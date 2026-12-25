/** Chapter 4 content: definitions, explanations and quick check */
export const chapter = {
    number: 4,
    slug: 'cookies-sessions',
    title: 'Cookies and Staying Signed In',
    passMessage: 'Well done! You know how login cookies work and how to protect them. One chapter to go: security headers.',
    sections: {
        '4.1': {
            title: 'Why Websites Need Cookies',
            definition: 'A cookie is a small piece of text that a site asks your browser to keep. The browser sends it back with later requests to that site.',
            explain: [
                'HTTP is stateless, so a server needs some way to connect one request to the next. A cookie does that: the server gives the browser a value, and the browser returns it each time.',
                'Cookies are also used for settings, shopping carts and tracking. The ones that keep you signed in matter most to attackers.'
            ],
            terms: [
                ['Cookie', 'a named value the browser keeps for a site'],
                ['First-party cookie', 'one that belongs to the site you are visiting'],
                ['Third-party cookie', 'one that belongs to another site whose content is on the page']
            ],
            deeper: {
                title: 'other ways to remember you',
                text: ['Some apps keep a signed token, such as a JWT, in place of a session ID. It carries facts about you, with a signature so that changes can be detected. It may be stored in a cookie or in the page\'s own storage.', 'Page storage (localStorage) can be read by any script on the page, and it has no HttpOnly option, so a script injected by an attacker can read it.']
            }
        },
        '4.2': {
            title: 'The Life of a Login Cookie',
            definition: 'A session is the server\'s record of a signed-in visitor. A session cookie carries the ID that links the browser to that record.',
            explain: [
                'After checking your password, the server creates a random session ID, saves it, and sends it in a <code>Set-Cookie</code> header. The browser returns it in a <code>Cookie</code> header with later requests to that site.',
                'Anyone who obtains the ID can act as you until the session ends. So IDs must be long and random, and signing out must end the session on the server, not just delete the cookie.'
            ],
            terms: [
                ['Session', 'the server\'s record of a signed-in visitor'],
                ['Session ID', 'the random code that points to that record'],
                ['Set-Cookie', 'the response header that gives the browser a cookie'],
                ['Session hijacking', 'using someone else\'s session ID']
            ],
            watch: { 'scene-cookie': 'the password is sent once, but the cookie travels with every click.' },
            deeper: {
                title: 'session fixation and expiry',
                text: ['In <strong>session fixation</strong>, an attacker makes you use an ID they already know, then waits for you to sign in. The defense is to issue a new ID at every sign-in.', 'Good sites also end sessions after a period of inactivity, and after a maximum length, so that a stolen ID does not work for long.']
            }
        },
        '4.3': {
            title: 'Protecting Cookies',
            definition: 'Cookie attributes are settings, added when a cookie is set, that limit who can read it and when it is sent.',
            explain: [
                '<strong>HttpOnly</strong> hides the cookie from scripts. <strong>Secure</strong> sends it only over https. <strong>SameSite</strong> limits sending it when another site starts the request.',
                'Each one answers a different attack, so good sites use all three. None of them fixes the underlying bug: HttpOnly stops a script from reading the cookie, but the script can still act inside the page.'
            ],
            terms: [
                ['XSS', 'cross-site scripting: an attacker\'s script runs in someone else\'s page'],
                ['CSRF', 'cross-site request forgery: another site makes your browser send a request you did not intend'],
                ['Sniffing', 'reading traffic on a shared network']
            ],
            idea: { 'cookie-attack-sim': 'each attribute stops one kind of attack and does nothing against the others.' },
            deeper: {
                title: 'SameSite in detail',
                text: ['"Site" here means the scheme plus the registered domain, so <code>app.shop.example</code> and <code>www.shop.example</code> count as the same site.'],
                list: [
                    '<strong>Strict:</strong> never sent on requests from other sites, even when you follow a link.',
                    '<strong>Lax:</strong> sent when you follow a link (a top-level GET), but not for forms that use POST or for hidden requests. Some browsers, such as Chrome, treat cookies with no SameSite setting as Lax.',
                    '<strong>None:</strong> always sent, and only accepted together with Secure.',
                    'Sites should also use CSRF tokens, because an app that changes data with a GET request is not protected by Lax.'
                ]
            }
        },
        '4.4': {
            title: 'Reading a Set-Cookie Line',
            definition: 'A Set-Cookie header gives a cookie\'s name and value, followed by attributes that set its scope, lifetime and protection.',
            explain: [
                '<strong>Domain</strong> and <strong>Path</strong> set the scope: which addresses receive it. <strong>Max-Age</strong> or <strong>Expires</strong> sets its lifetime. With neither, it is a session cookie, which normally goes when the browser closes.',
                'A scope that is too wide gives the cookie to places that do not need it. Naming a Domain shares the cookie with every subdomain, so one weak subdomain can put it at risk.'
            ],
            terms: [
                ['Scope', 'the addresses a cookie is sent to'],
                ['Session cookie', 'one with no end date'],
                ['Persistent cookie', 'one with an end date, kept after closing the browser'],
                ['Host-only cookie', 'one with no Domain, sent only to the exact host that set it']
            ],
            watch: { 'set-cookie-explorer': 'which pieces set the scope, which set the lifetime, and which protect the cookie.' },
            idea: { 'cookie-jar-sim': 'the browser decides what to send by site and path, and removes cookies when their time is up.' },
            deeper: {
                title: 'Path is not protection, and name prefixes',
                text: ['Path controls when a cookie is sent. It does not protect it: other pages on the same site can often still reach it.', 'Names that start with <code>__Host-</code> or <code>__Secure-</code> make the browser insist on certain settings. For example, a <code>__Host-</code> cookie must be Secure, must have <code>Path=/</code>, and must not name a Domain.']
            }
        },
        '4.5': {
            title: 'Signed Tokens',
            definition: 'A signed token carries facts about you, together with a signature that shows whether anyone has changed them. The best-known kind is the JSON Web Token (JWT).',
            explain: [
                'With a session ID, the facts stay on the server and the browser holds only a code. With a token, the browser holds the facts themselves. The server does not need to look anything up. It only checks the signature.',
                'It is like a festival wristband. Anyone can read it, but only the organizers can make one that passes the check at the gate. So a token should not contain secrets, and the server must check the signature every time.'
            ],
            terms: [
                ['Payload', 'the part of a token that holds the facts'],
                ['Signature', 'a value made from the token and a key. Any change makes it wrong'],
                ['Signing key', 'the secret used to make and check signatures'],
                ['Expiry', 'the time after which the token is refused']
            ],
            idea: { 'token-sim': 'you can read all of it, but you cannot change it without being noticed.' },
            deeper: {
                title: 'signing out is harder',
                text: ['To end a session, the server deletes its record. A token has no record to delete, so it works until it expires. Many apps therefore use tokens that last only a few minutes and replace them often, or keep a list of canceled tokens.', 'In this example the same key makes and checks the signature. Other tokens use a pair of keys: a private one to sign, and a public one that anybody may use to check.']
            }
        }
    },
    quiz: [
        {
            question: 'After you sign in, how does the server know the next request is from you?',
            options: [
                ['The browser returns the session cookie with it', 'The session ID in the cookie points to the server\'s record of you.'],
                ['The browser sends your password again each time', 'It is sent once, at sign-in.'],
                ['HTTP remembers the connection', 'HTTP is stateless. The cookie is what links your requests.']
            ]
        },
        {
            question: 'An attacker gets a script to run in a page. Which attribute stops it reading the session cookie?',
            options: [
                ['HttpOnly', 'It hides the cookie from page scripts.'],
                ['Secure', 'That makes the browser send the cookie only over https.'],
                ['SameSite', 'That limits sending the cookie on requests from other sites.']
            ]
        },
        {
            question: 'What does the Secure attribute do?',
            options: [
                ['The cookie is only sent over https', 'So it cannot be read by someone on the same network.'],
                ['The cookie\'s value is encrypted on your disk', 'It only controls when the cookie is sent.'],
                ['Nobody but you can sign in', 'It does not check who you are.']
            ]
        },
        {
            question: 'A bank uses <code>SameSite=Strict</code>. You follow a link to it from another site. What happens?',
            options: [
                ['The cookie is not sent, so you appear signed out at first', 'Strict leaves it out of every request that starts on another site.'],
                ['The cookie is sent because you clicked a link', 'That is how Lax behaves.'],
                ['The browser blocks the bank\'s page', 'The page opens, just without your cookie.']
            ]
        }
    ]
};
