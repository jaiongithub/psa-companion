/** Chapter 2 content: definitions, explanations and quick check */
export const chapter = {
    number: 2,
    slug: 'url-anatomy',
    title: 'The Parts of a Web Address',
    passMessage: 'Well done! You can read a web address. Next: how browsers and servers talk.',
    sections: {
        '2.1': {
            title: 'What Is a URL?',
            definition: 'A URL (Uniform Resource Locator) is the address of something on the web. It says how to reach it, where it is, and which thing you want.',
            explain: [
                'Every page, picture and file on the web has a URL. Because a URL is only text, anyone can read and change it before pressing Enter. Testers do this constantly: changing one number in a URL is often the first thing they try.'
            ],
            terms: [
                ['URL', 'the address of something on the web'],
                ['Resource', 'the thing at that address, such as a page, picture or piece of data']
            ],
            deeper: {
                title: 'URI, URL and URN',
                text: [
                    'A <strong>URI</strong> is any text that identifies something. A <strong>URL</strong> is a URI that also tells you how to reach it. A <strong>URN</strong> is a URI that only names it, such as <code>urn:isbn:0451450523</code> for a book.',
                    'The format is defined in a standard called RFC 3986. Browsers follow a newer document, the WHATWG URL Standard, which simply calls them all URLs.'
                ]
            }
        },
        '2.2': {
            title: 'What Each Part Does',
            definition: 'A URL is made of parts, always in the same order: scheme, host, port, path, query and fragment. Each part is used by something different.',
            explain: [
                'The browser reads the scheme, finds the host with DNS, and connects to the port. It sends the path and query to the server. It keeps the fragment for itself.',
                'The path and query reach the app\'s code, so they are where many attacks begin. The host decides which site you are really on, which is why fake links try to make it look familiar.'
            ],
            terms: [
                ['Scheme', 'how to talk, such as <code>https</code>'],
                ['Host', 'which site, such as <code>www.shop.example</code>'],
                ['Subdomain', 'a named section in front of the domain, such as <code>www</code>'],
                ['Port', 'which numbered door on the server (443 for https, 80 for http)'],
                ['Path', 'which page or file'],
                ['Query', 'extra details, written as <code>name=value</code> and joined with <code>&amp;</code>'],
                ['Fragment', 'a place on the page, after <code>#</code>'],
                ['Origin', 'scheme, host and port together; browsers use it to keep sites apart']
            ],
            watch: { 'scene-url-parts': 'who uses each part: the browser, DNS, the server\'s computer or the app.' },
            idea: { 'url-explorer': 'each part can fail in its own way, and the error tells you which part it was.' },
            deeper: {
                title: 'reading a host name safely',
                text: [
                    'Read a host from right to left. In <code>login.bank.example</code>, <code>.example</code> is the top-level domain, <code>bank.example</code> is the registered domain, and <code>login</code> is a subdomain.',
                    'So <code>bank.example.evil.test</code> belongs to <code>evil.test</code>, not to the bank. Phishing links rely on people reading only the beginning.',
                    'Older URLs could also carry a user name before an @ sign, as in <code>https://bank.example@evil.test</code>. Everything before the @ is ignored when choosing the site, so this link goes to <code>evil.test</code>.'
                ]
            }
        },
        '2.3': {
            title: 'Special Characters in a URL',
            definition: 'URL encoding (also called percent-encoding) replaces a character that has a special job, or is not allowed, with a percent sign and a two-digit code.',
            explain: [
                'Characters such as <code>?</code>, <code>&amp;</code> and <code>#</code> divide a URL into parts. If your data contains one, it must be encoded so it is read as data and not as a divider. The server turns the code back before using it.',
                'Encoding is not encryption: anyone can reverse it. Attackers also use it to disguise input. <code>../</code> can be written <code>%2e%2e%2f</code>, which a careless filter may not recognize.'
            ],
            terms: [
                ['Reserved character', 'one with a special job in a URL'],
                ['Percent-encoding', 'writing a character as % and two digits or letters'],
                ['Decoding', 'turning the code back into the character']
            ],
            idea: { 'url-encoding-sim': 'without encoding, the server cannot tell your data from the URL\'s own punctuation.' },
            deeper: {
                title: 'where the codes come from, and double encoding',
                text: [
                    'The two digits are the character\'s number in hexadecimal (base 16). An ampersand is number 38, which is 26 in hexadecimal, so it becomes <code>%26</code>. Characters outside basic English use several codes in a row: é becomes <code>%C3%A9</code>.',
                    'In a query, a space may appear as <code>%20</code> or <code>+</code>. In a path, only <code>%20</code> means a space.',
                    'Encoding a percent sign gives <code>%25</code>, so <code>%2e</code> can be encoded again as <code>%252e</code>. If a filter decodes once and the app decodes again, the attack appears after the check. You will use this trick in the Path Traversal labs.'
                ]
            }
        },
        '2.4': {
            title: 'The # Part Stays in Your Browser',
            definition: 'The fragment is the part of a URL after #. The browser uses it to find a place on the page and does not send it to the server.',
            explain: [
                'When only the fragment changes, the browser scrolls and contacts nobody. The server\'s records will not contain it.',
                'Scripts on the page can still read it. If a script puts the fragment into the page carelessly, an attacker can send a link whose fragment contains code, and the server has no chance to spot it.'
            ],
            terms: [
                ['Fragment', 'the part after #'],
                ['Server log', 'the server\'s record of requests it received']
            ],
            watch: { 'scene-fragment': 'the server\'s log. The # part never appears in it.' },
            deeper: {
                title: 'fragments in modern apps',
                text: [
                    'Some apps use the fragment to remember which screen you are on, so the address changes without loading a new page.',
                    'Because scripts read it, the fragment is a common source for <strong>DOM-based XSS</strong>, an attack that happens entirely inside the browser.'
                ]
            }
        }
    },
    quiz: [
        {
            question: 'In <code>https://www.shop.example/hats?color=blue#sizes</code>, which part is the query?',
            options: [
                ['<code>?color=blue</code>', 'The query starts with ? and carries extra details.'],
                ['<code>/hats</code>', 'That is the path.'],
                ['<code>#sizes</code>', 'That is the fragment.']
            ]
        },
        {
            question: 'You open <code>https://www.shop.example/search?q=laptop#specs</code>. What does the server receive?',
            options: [
                ['<code>GET /search?q=laptop</code>', 'The browser keeps #specs for itself.'],
                ['<code>GET /search?q=laptop#specs</code>', 'The # part never leaves the browser.'],
                ['<code>GET /search</code>', 'The path and the query are both sent.']
            ]
        },
        {
            question: 'Why must <code>&amp;</code> be written as <code>%26</code> when it is part of a search word?',
            options: [
                ['Otherwise the server reads it as the start of another detail', 'Encoding marks it as data, not punctuation.'],
                ['To keep the search word secret', 'Encoding is not encryption. Anyone can turn it back.'],
                ['Because servers cannot store the & character', 'They can. The trouble is its special job in a URL.']
            ]
        },
        {
            question: 'Which site does <code>https://bank.example.evil.test/login</code> belong to?',
            options: [
                ['<code>evil.test</code>', 'Read the host from right to left. The bank\'s name is only a subdomain here.'],
                ['<code>bank.example</code>', 'That is just a subdomain in front of another domain. Read from the right.'],
                ['Both', 'A host belongs to one registered domain, found by reading from the right.']
            ]
        }
    ]
};
