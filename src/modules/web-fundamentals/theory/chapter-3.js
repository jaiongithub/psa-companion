/** Chapter 3 content: definitions, explanations and quick check */
export const chapter = {
    number: 3,
    slug: 'http-protocol',
    title: 'How Browsers and Servers Talk',
    passMessage: 'Well done! You can read requests and responses. Next: how websites remember you.',
    sections: {
        '3.1': {
            title: 'What Is HTTP?',
            definition: 'HTTP (Hypertext Transfer Protocol) is the set of rules browsers and servers use to exchange messages. The client sends a request and the server returns a response.',
            explain: [
                'HTTP is <strong>stateless</strong>: each request stands alone, and the server does not remember earlier ones. It is like a busy diner that forgets your table once the plate arrives.',
                'Because requests are just messages, testers can capture one, change it and send it again. Tools such as Burp Suite exist for exactly this.'
            ],
            terms: [
                ['Request', 'the message asking for something'],
                ['Response', 'the message answering it'],
                ['Stateless', 'keeping no memory between requests'],
                ['Protocol', 'an agreed set of rules for communicating']
            ],
            watch: { 'scene-http': 'one page needs two requests, and the server does not recognize the browser at the end.' },
            deeper: {
                title: 'versions of HTTP',
                text: ['HTTP began around 1990 with Tim Berners-Lee\'s work at CERN. HTTP/1.1 sends readable text. HTTP/2 and HTTP/3 pack the same information into a compact binary form so it travels faster. The ideas (methods, headers, status codes) are the same in all of them, and testing tools show every version as text.']
            }
        },
        '3.2': {
            title: 'A Simple Website',
            definition: 'A static site is a set of files. The server finds the requested file and sends it unchanged, one request per file.',
            explain: [
                'The browser asks for the HTML first. The HTML names other files, such as styles and pictures, and the browser requests each of them. To save time it keeps copies and reuses them. This is called caching.',
                'With no code running for each visitor, there is less to attack. Still, a server that sends files it should not, such as backups or settings, gives secrets away.'
            ],
            terms: [
                ['HTML', 'the file that describes the page'],
                ['Cache', 'saved copies kept for reuse'],
                ['Network tab', 'the list of requests in a browser\'s developer tools (press F12)']
            ],
            idea: { 'bakery-sim': 'a page is many requests, and saved copies reduce them.' }
        },
        '3.3': {
            title: 'A Web App',
            definition: 'In a dynamic app, the server runs code for each request. It can check who is asking, use a database, and return data made for that request.',
            explain: [
                'The page often stays open while JavaScript sends small requests in the background and updates only part of the screen. The replies usually contain data, in a format called JSON, not whole pages.',
                'Two checks matter here. <strong>Authentication</strong> asks who you are. <strong>Authorization</strong> asks whether you are allowed. Forgetting the second one is among the most common and serious web weaknesses.'
            ],
            terms: [
                ['Authentication', 'proving who you are'],
                ['Authorization', 'deciding what you may do'],
                ['JSON', 'a common text format for data'],
                ['Fetch (AJAX)', 'a background request made by a page\'s script']
            ],
            idea: { 'shop-sim': 'the cookie answers "who are you?", and the server still has to ask "are you allowed?".' },
            deeper: {
                title: 'what the database is asked',
                text: [
                    'Many apps use a language called SQL to talk to the database. The shop\'s search might run something like:',
                    '<code class="block p-3 rounded-lg bg-slate-900 text-emerald-300 font-mono">SELECT name, price FROM products WHERE name LIKE \'%laptop%\'</code>',
                    'The word you typed ends up inside that command. If the app glues your text in without care, you can change the command itself. That is <strong>SQL injection</strong>. The fix is to send the command and your text separately (a parameterized query).'
                ]
            }
        },
        '3.4': {
            title: 'Methods: What You Want to Do',
            definition: 'The method is the first word of a request. It tells the server what action you want, such as reading, adding, replacing or removing.',
            explain: [
                'Methods are a promise about behavior. A <strong>safe</strong> method only reads. An <strong>idempotent</strong> method can be repeated and leave the same result. GET is both. PUT and DELETE are idempotent. POST is neither.',
                'The promise is only as good as the code. Some apps guard one method and forget another, so testers often try the same address with a different method.'
            ],
            terms: [
                ['Safe', 'reads without changing anything'],
                ['Idempotent', 'repeating it leaves the same result as doing it once']
            ],
            idea: { 'methods-sim': 'sending twice shows which methods are safe to repeat.' },
            deeper: {
                title: 'HEAD, OPTIONS and PATCH',
                text: [],
                list: [
                    '<strong>HEAD</strong> is like GET but returns only the headers. It is useful for checking a file\'s size or whether it exists. It is safe and idempotent.',
                    '<strong>OPTIONS</strong> asks what is allowed. Browsers send it automatically before some requests to another site; this is called a CORS preflight.',
                    '<strong>PATCH</strong> changes part of something, where PUT replaces all of it. It is not guaranteed to be idempotent.'
                ]
            }
        },
        '3.5': {
            title: 'The Parts of a Message',
            definition: 'An HTTP message has a first line, then headers, an empty line, and an optional body.',
            explain: [
                'In a request the first line holds the method, path and version. In a response it holds the version and status code. Headers add details, one per line. The empty line tells the reader that the body begins.',
                'Everything in a request comes from the client, including the headers, so a server must not trust any of it without checking.'
            ],
            terms: [
                ['Header', 'one <code>Name: value</code> line of extra detail'],
                ['Body', 'the content, such as a form, a page or a file'],
                ['CRLF', 'the two invisible characters that end each line, written <code>\\r\\n</code>'],
                ['Content-Type', 'the header that names the body\'s format']
            ],
            watch: { 'message-explorer': 'the empty line, and how the Content-Type header changes with the body.' },
            deeper: {
                title: 'why line endings matter',
                text: ['If an app copies your input into a header and does not remove line endings, you can add lines of your own. This is header (CRLF) injection.', 'The end of the body is marked by a length header or sent in labeled pieces. When two servers in a chain disagree about where a message ends, an attacker can hide one request inside another. This is called request smuggling.']
            }
        },
        '3.6': {
            title: 'Status Codes: How It Went',
            definition: 'A status code is a three-digit number in a response that says how the request went. Its first digit gives the kind of result.',
            explain: [
                '<strong>2xx</strong> worked. <strong>3xx</strong> go somewhere else. <strong>4xx</strong> there is a problem with the request. <strong>5xx</strong> there is a problem on the server. (1xx means "still working" and is rarely seen.)',
                'Codes are clues. A 403 where you expected 404 reveals that something exists. A 500 after odd input suggests that the app did not handle it well.'
            ],
            terms: [
                ['401 Unauthorized', 'the server does not know who you are'],
                ['403 Forbidden', 'it knows, and you are not allowed'],
                ['404 Not Found', 'nothing at that address'],
                ['500 Internal Server Error', 'the server\'s code failed']
            ],
            watch: { 'status-sim': 'the difference between 401 and 403, which are easily confused.' },
            deeper: {
                title: 'redirects',
                text: ['301 means moved for good and 302 means moved for now. 307 and 308 do the same but keep the original method. The new address is in the <code>Location</code> header.', 'A redirect response can have a body too. Browsers do not show it, but testing tools do. One of the Access Control labs depends on this.']
            }
        },
        '3.7': {
            title: 'Useful Headers',
            definition: 'Headers are extra instructions or facts sent with a message, written as a name and a value.',
            explain: [
                'Response headers can tell a browser to store a cookie, go elsewhere, keep a copy, or treat the body as a certain type. Request headers describe the browser and what it wants.',
                'Users can change any request header, so it is unsafe to use one as proof of identity or permission.'
            ],
            terms: [
                ['Host', 'request: which site is wanted'],
                ['User-Agent', 'request: which browser is asking'],
                ['Referer', 'request: which page you came from (the odd spelling is official)'],
                ['Cookie', 'request: cookies the browser is returning']
            ]
        }
    },
    quiz: [
        {
            question: 'What does it mean that HTTP is stateless?',
            options: [
                ['The server does not remember earlier requests by itself', 'Each request stands alone. Cookies are the usual fix.'],
                ['The server cannot store any data', 'It can, in a database. It just does not link your requests together by itself.'],
                ['Messages are not scrambled', 'That is about http and https, not about memory.']
            ]
        },
        {
            question: 'A page\'s HTML mentions one picture and one style file. How many requests does a first visit need?',
            options: [
                ['Three', 'One each for the HTML, the picture and the style file.'],
                ['One', 'The HTML only names the other files. The browser must ask for each.'],
                ['Two', 'Do not forget the HTML itself.']
            ]
        },
        {
            question: 'You are signed in as a customer and try to delete a product. Which code says "I know who you are, but no"?',
            options: [
                ['403 Forbidden', 'The server identified you and refused.'],
                ['401 Unauthorized', 'That means the server does not know who you are.'],
                ['404 Not Found', 'That means there is nothing at that address.']
            ]
        },
        {
            question: 'What separates the headers of a message from its body?',
            options: [
                ['An empty line', 'On the wire it is written \\r\\n\\r\\n.'],
                ['The word BODY', 'There is no such word. Look again at the parts of a message.'],
                ['The Content-Type header', 'That names the format of the body. It does not mark where the body starts.']
            ]
        }
    ]
};
