/** Chapter 6 content: definitions, explanations and quick check */
export const chapter = {
    number: 6,
    slug: 'inside-the-browser',
    title: 'Inside the Browser',
    passMessage: 'Well done! You know what a browser does with a page, and what its user can change. Next: what happens behind the server.',
    sections: {
        '6.1': {
            title: 'How a Page Is Built',
            definition: 'A web page is usually made from three kinds of code. HTML gives it content and structure, CSS gives it its look, and JavaScript gives it behavior.',
            explain: [
                'The browser starts with the HTML and works down it from top to bottom. The HTML names the style and script files the page needs, and the browser fetches those too.',
                'Each kind of code has its own job. Take the CSS away and the page is plain but readable. Take the JavaScript away and it may look perfect, but some buttons do nothing.'
            ],
            terms: [
                ['HTML', 'the words, pictures, links and forms on a page'],
                ['CSS', 'the colors, sizes and layout'],
                ['JavaScript', 'code that runs in the page and reacts to you'],
                ['Tag', 'a label in HTML, such as <code>&lt;h1&gt;</code> for a main heading']
            ],
            watch: { 'scene-page-build': 'what changes on the screen as each file arrives.' },
            idea: { 'layers-sim': 'the page still has its content without CSS and JavaScript, because the content is in the HTML.' },
            deeper: {
                title: 'why the order matters',
                text: ['Browsers usually wait for the CSS before showing a page, so that you do not see it unstyled first. An ordinary script also makes the browser stop reading the HTML until the script has run. That is why many pages mark scripts with <code>defer</code>, which means "run this after the HTML has been read".']
            }
        },
        '6.2': {
            title: 'Who Builds the Page?',
            definition: 'In a single-page application (SPA), the browser loads one nearly empty page and a script. The script then asks for data and builds each screen itself.',
            explain: [
                'In the older style, the server builds the HTML for every screen, and each click loads a new page. In a single-page application, the server mostly sends data, and the browser turns it into something you can read.',
                'The address the script asks for data is called an API. Anyone can send it a request directly, without using the page. So the server must decide what each visitor may receive, and not rely on the page to hide it.'
            ],
            terms: [
                ['Single-page application', 'one page whose script draws every screen'],
                ['API', 'addresses that return data for programs to use'],
                ['Server-side rendering', 'the server builds the HTML'],
                ['Client-side rendering', 'the browser builds the page from data']
            ],
            idea: { 'who-builds-sim': 'the same shop, built in two places. Compare what travels when you open a product.' },
            deeper: {
                title: 'how to tell which kind you are looking at',
                text: ['Choose "View page source". If the words you see on the screen are in the source, the server built them. If the source is almost empty and mentions a large script, the browser did.', 'Many modern sites do both. The server builds the first screen so it appears quickly, and the script takes over after that.']
            }
        },
        '6.3': {
            title: 'The Live Page (DOM)',
            definition: 'The Document Object Model (DOM) is the browser\'s live copy of the page, arranged as a tree. Scripts can read it and change it, and the screen follows.',
            explain: [
                'When the browser reads HTML, it builds a tree. The page is the trunk, and each heading, list and button is a branch. What you see is drawn from this tree, not from the HTML text.',
                'So the page you are looking at can be very different from the HTML the server sent. The original stays the same while scripts add, change and remove parts of the tree.'
            ],
            terms: [
                ['DOM', 'the live tree the browser builds from the HTML'],
                ['Element', 'one item in the tree, such as a heading'],
                ['Parent and child', 'an element and the ones inside it'],
                ['Page source', 'the HTML as it arrived, before any script changed the page']
            ],
            idea: { 'dom-sim': 'run a line of code, watch the tree change, then compare it with the HTML the server sent.' },
            deeper: {
                title: 'text or HTML?',
                text: ['A script can put something into the page in two ways. <code>textContent</code> shows it as plain words. <code>innerHTML</code> reads it as HTML, so any tags in it become part of the page.', 'The difference matters when the words came from a visitor. Words from other people should be shown as text.']
            }
        },
        '6.4': {
            title: 'Storage Inside the Page',
            definition: 'Local storage and session storage are two small stores a site can use in your browser. Its scripts put values in and read them back.',
            explain: [
                'Local storage is shared by every tab open on the site and stays until something removes it. Session storage belongs to one tab and goes when that tab is closed. Both survive a reload.',
                'Cookies (Chapter 4) are different: the browser sends them to the server by itself. Values in these two stores stay in the browser unless a script sends them. You can open and edit them, so they are fine for a color theme but not for deciding who is an administrator.'
            ],
            terms: [
                ['Local storage', 'shared by the site\'s tabs, kept until removed'],
                ['Session storage', 'for one tab, gone when it closes'],
                ['Key and value', 'the name of a stored item, and what is stored']
            ],
            idea: { 'storage-sim': 'before each button, guess which values will still be there.' },
            deeper: {
                title: 'exceptions worth knowing',
                text: [],
                list: [
                    'Duplicating a tab copies its session storage into the new tab. After that, each tab has its own.',
                    'If your browser reopens the tabs you had last time, it may bring their session storage back too.',
                    'In a private window, local storage is removed when the last private window closes.',
                    'Any script running in the page can read both stores, including scripts loaded from other companies.'
                ]
            }
        },
        '6.5': {
            title: 'Keeping Sites Apart',
            definition: 'The same-origin policy is a browser rule. A script may read data from its own origin, but not from another one unless that site allows it.',
            explain: [
                'You may have your email open in one tab and a game in another. Without this rule, a script in the game could ask for your inbox and read the answer.',
                'An origin is the scheme, the host and the port together. All three must match. If one is different, the browser treats the two addresses as strangers, even when the names look alike.'
            ],
            terms: [
                ['Origin', 'scheme, host and port, such as <code>https://mail.example</code>'],
                ['Same-origin policy', 'scripts may not read another origin\'s data'],
                ['CORS', 'the headers a site uses to allow chosen origins to read its data']
            ],
            watch: { 'scene-same-origin': 'the reply does arrive. The browser is the one that refuses to hand it over.' },
            idea: { 'origin-sim': 'the path does not matter. The scheme, host and port all do.' },
            deeper: {
                title: 'what the rule does not stop',
                text: ['The rule is mainly about <em>reading</em>. A page may still link to other sites, show their pictures, run scripts it loads from them, and send them simple forms.', 'So the rule does not replace the server\'s own checks. Chapter 4 showed how the SameSite cookie setting deals with some requests that other sites start.']
            }
        },
        '6.6': {
            title: 'You Control Your Browser',
            definition: 'A client-side check is a rule tested in the browser. It helps honest visitors avoid mistakes, but it is not a security control.',
            explain: [
                'Chapter 1 said that anything in the front end can be changed or skipped. Here you can do it yourself. The quantity box below accepts 1 to 10, but that rule is only a few characters in the page, and the page is on your computer.',
                'Client-side checks are still useful. They give a quick, friendly answer without a trip to the server. They are just not the last word.'
            ],
            terms: [
                ['Client-side check', 'a rule tested in the browser'],
                ['Attribute', 'an extra setting on a tag, such as <code>max="10"</code>'],
                ['Server-side check', 'a rule tested where the visitor cannot reach it']
            ],
            idea: { 'quantity-sim': 'the message leaves only after the page agrees, and you can change what the page agrees to.' },
            deeper: {
                title: 'other things that are only in the page',
                text: ['Grayed-out buttons, hidden menus and drop-down lists are rules in the page too. A button missing from your screen does not mean the server would refuse the request behind it.', 'A request can also be written without any page, using a small program or a testing tool. The server cannot tell the difference.']
            }
        },
        '6.7': {
            title: 'Developer Tools',
            definition: 'Developer tools are panels built into every major desktop browser. They show the live page, its messages, its errors and what it has stored.',
            explain: [
                'Press F12, or right-click a page and choose Inspect. On a Mac you can also press Option + Command + I. Four tabs answer most questions, and the practice panel below has a small version of each.',
                'Looking at a page with these tools changes nothing on the server. Changes you make in them affect only your own copy and vanish when you reload.'
            ],
            terms: [
                ['Elements', 'the live page, as a tree (Inspector in Firefox)'],
                ['Console', 'messages and errors from scripts'],
                ['Network', 'every request and its response'],
                ['Application', 'cookies and stored values (Storage in Firefox and Safari)']
            ],
            idea: { 'devtools-sim': 'decide what kind of question it is first. Then choose the tab.' }
        }
    },
    quiz: [
        {
            question: 'A page looks right, but its "Add to cart" button does nothing. Which file is the most likely cause?',
            options: [
                ['The JavaScript file', 'JavaScript gives a page its behavior, such as reacting to a click.'],
                ['The CSS file', 'CSS controls the look. The page looks right, so it probably arrived.'],
                ['The HTML file', 'The words and the button are on the screen, so the HTML arrived.']
            ]
        },
        {
            question: 'A script changes a heading from "Gadgets" to "Big Sale". What does "View page source" show?',
            options: [
                ['Gadgets', 'The source is the HTML as it arrived. The script changed the live page (the DOM).'],
                ['Big Sale', 'That is in the live page. The source does not follow the changes.'],
                ['Both headings', 'The source keeps only what the server sent.']
            ]
        },
        {
            question: 'You close a tab and later open the site again in a new one. Which value is still there?',
            options: [
                ['One saved in local storage', 'Local storage stays until something removes it.'],
                ['One saved in session storage', 'Session storage belongs to a tab and goes when the tab is closed.'],
                ['Neither of them', 'Local storage is not tied to a tab, so it is still there.']
            ]
        },
        {
            question: 'Which address has the same origin as <code>https://www.shop.example/hats</code>?',
            options: [
                ['<code>https://www.shop.example/cart</code>', 'Scheme, host and port all match. The path does not matter.'],
                ['<code>http://www.shop.example/hats</code>', 'The scheme is different: http, not https.'],
                ['<code>https://api.shop.example/hats</code>', 'The host is different: api, not www.']
            ]
        },
        {
            question: 'A form\'s quantity box allows no more than 10. What can the server be sure of?',
            options: [
                ['Nothing, so it must check the quantity itself', 'The rule is in the page, and visitors can change their copy of the page.'],
                ['The quantity is never more than 10', 'Only honest visitors using the unchanged page are limited to 10.'],
                ['The quantity is always a number', 'A request can contain any text at all.']
            ]
        }
    ]
};
