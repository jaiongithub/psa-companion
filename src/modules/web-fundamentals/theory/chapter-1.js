/** Chapter 1 content: definitions, explanations and quick check */
export const chapter = {
    number: 1,
    slug: 'web-app-overview',
    title: 'How Web Apps Work',
    passMessage: 'Well done! You know how web apps are put together. Next: what the parts of a web address mean.',
    sections: {
        '1.1': {
            title: 'What Is a Web Application?',
            definition: 'A web application is a program you use through a browser. What it shows depends on who you are and what you do.',
            explain: [
                'When you open a site, your browser asks another computer, the server, for it. On a <strong>static website</strong> the server sends back a ready-made file, so everyone sees the same thing. In a <strong>web application</strong> the server runs code, often looks things up in a database, and builds an answer for you.',
                'This matters for security. A web application accepts input and holds private data, so there is more that can go wrong and more worth stealing.'
            ],
            terms: [
                ['Client', 'the program that asks, usually your browser'],
                ['Server', 'the computer that answers'],
                ['Static', 'the same file for every visitor'],
                ['Dynamic', 'built for each visitor when they ask']
            ],
            watch: { 'scene-static-vs-app': 'the same two people get identical pages from the first site and different pages from the second.' },
            deeper: {
                title: 'one site can be both',
                text: ['Most large sites mix the two. Pictures and styles are static files, while the account pages are dynamic. JavaScript also lets a static page fetch live data after it has loaded.', 'Pages can be built on the server before they are sent (server-side rendering) or in your browser from data it receives (client-side rendering). Both are web applications.']
            }
        },
        '1.2': {
            title: 'Front End and Back End',
            definition: 'The front end is the part of an app that runs in your browser. The back end is the part that runs on the server, including its database.',
            explain: [
                'The front end shows things and collects what you type. The back end makes the decisions: it checks the rules, works out prices, and saves data.',
                'You control your own browser, so anything in the front end can be changed or skipped. That is why every important check must also happen in the back end. Many of the attacks you will learn work because an app forgot this.'
            ],
            terms: [
                ['HTML, CSS, JavaScript', 'the words, the look and the behavior of a page'],
                ['Database', 'where an app keeps its data'],
                ['API', 'the set of requests a back end accepts from other programs'],
                ['Validation', 'checking that input is acceptable before using it']
            ],
            idea: { 'coffee-order-sim': 'the phone can ask for anything, but only the shop\'s computer decides.' },
            deeper: {
                title: 'what real apps are built with',
                text: ['There are many choices on each side. You do not need to know them all to test an app.'],
                list: [
                    '<strong>Front end:</strong> HTML, CSS and JavaScript, often with a framework such as React, Vue or Angular.',
                    '<strong>Back end languages:</strong> JavaScript (Node.js), Python, Java, Go, PHP and others.',
                    '<strong>Databases:</strong> PostgreSQL and MySQL store data in tables. MongoDB stores documents. Redis keeps quick lookups in memory.',
                    '<strong>Example, Uber:</strong> phone apps in front, with many small services written in Go and Java behind them.',
                    '<strong>Example, YouTube:</strong> a JavaScript site in front, with C++ and Python services and several large databases behind it.'
                ]
            }
        },
        '1.3': {
            title: 'Web Application Firewall (WAF)',
            definition: 'A web application firewall is a filter in front of a web app. It reads each request and blocks the ones that look harmful.',
            explain: [
                'An ordinary network firewall mostly decides by address and port number. A WAF reads the <em>contents</em> of web requests, so it can notice an attack hidden in a search box.',
                'It uses three main methods: rules for known attacks, a score for unusual requests, and limits on how many requests one visitor may send. A WAF is an extra layer. It does not fix the weakness in the app, it can block innocent requests by mistake, and a well-disguised attack may get past it.'
            ],
            terms: [
                ['Rule (signature)', 'a pattern seen in a known attack'],
                ['Anomaly score', 'points for how unusual a request looks'],
                ['Rate limit', 'the most requests allowed in a period of time'],
                ['False positive', 'a harmless request blocked by mistake']
            ],
            watch: { 'scene-firewall': 'the same gate makes four different decisions, each for a different reason.' },
            deeper: {
                title: 'products, layers and getting past a WAF',
                text: [
                    'Well-known WAFs include Cloudflare, AWS WAF, Akamai and the open-source ModSecurity. Many use the OWASP Core Rule Set, a free collection of attack patterns.',
                    'Network engineers describe the internet in seven layers. A WAF works at layer 7, the application layer, where web requests are read.',
                    'Attackers try to get past rules by writing the same attack differently, for example with encoded characters (Chapter 2). So developers must fix the app itself, not rely on the WAF.'
                ]
            }
        },
        '1.4': {
            title: 'What Happens When You Open a Website',
            definition: 'Opening a website means finding the server\'s address, connecting to it securely, asking for the page, and drawing the reply.',
            explain: [
                'Computers find each other by number, not name, so the browser first asks <strong>DNS</strong> for the site\'s IP address. It then connects using <strong>TLS</strong>, which checks the site\'s certificate and scrambles everything that follows. Only then does it send the request.',
                'Each step is also a place where something can go wrong: a false DNS answer, an unscrambled connection, or a weakness in the app itself.'
            ],
            terms: [
                ['DNS', 'the directory that turns site names into IP addresses'],
                ['IP address', 'the number that identifies a computer on a network'],
                ['TLS', 'the method that scrambles the connection'],
                ['HTTPS', 'web messages sent through TLS'],
                ['Certificate', 'proof of which site you are connected to'],
                ['Rendering', 'the browser drawing the page']
            ],
            watch: { 'scene-open-website': 'what the person listening can see before and after the private line is set up.' },
            deeper: {
                title: 'what the animation leaves out',
                text: ['To keep the story short, the animation skips a few steps:'],
                list: [
                    '<strong>TCP handshake:</strong> most connections start with a short exchange to agree to talk. Newer HTTP/3 connections combine this with TLS.',
                    '<strong>Caching:</strong> browsers remember DNS answers and files for a while, so later visits skip steps.',
                    '<strong>Where TLS ends:</strong> the connection is often unscrambled at a front server (a reverse proxy, CDN or WAF) and then passed on inside the company\'s network.',
                    '<strong>Content delivery networks:</strong> copies of files are kept around the world so they arrive faster.'
                ]
            }
        }
    },
    quiz: [
        {
            question: 'Which of these is a web application and not just a static website?',
            options: [
                ['An email site that shows your own messages after you sign in', 'What you see depends on who you are, so the server builds it for you.'],
                ['A restaurant page with opening hours that look the same to everyone', 'Everyone gets the same ready-made file, so that is a static website.'],
                ['A photo of a menu stored on a server', 'A stored file that never changes for the visitor is static.']
            ]
        },
        {
            question: 'An app checks in the browser that a discount is no more than 10%. Why is that not enough?',
            options: [
                ['Users control their browser and can skip the check, so the back end must check too', 'The front end can always be changed or skipped by its user.'],
                ['Browsers cannot do arithmetic reliably', 'They can. The trouble is that the user controls the browser.'],
                ['The check is fine as long as the site uses HTTPS', 'HTTPS protects the message on its way. It does not stop the user changing it first.']
            ]
        },
        {
            question: 'What does a web application firewall do?',
            options: [
                ['Reads web requests and blocks those that look harmful', 'It is an extra layer in front of the app.'],
                ['Repairs weaknesses in the app\'s code', 'A WAF may hide a weakness for a while, but the code still needs fixing.'],
                ['Turns site names into IP addresses', 'That is the job of DNS.']
            ]
        },
        {
            question: 'What does the browser need DNS for?',
            options: [
                ['To find the IP address that belongs to a site name', 'Names are for people. Computers connect by number.'],
                ['To scramble the connection', 'That is what TLS does.'],
                ['To draw the page', 'The browser does that itself, once the files arrive.']
            ]
        }
    ]
};
