/** Chapter 7 content: definitions, explanations and quick check */
export const chapter = {
    number: 7,
    slug: 'behind-the-server',
    title: 'Behind the Server',
    passMessage: 'Well done! You know what a server does with a request, and where it should check. One chapter to go: where things can go wrong.',
    sections: {
        '7.1': {
            title: 'Choosing the Right Code',
            definition: 'A route is a rule that connects a method and a path to a piece of code. When a request arrives, the app finds the matching route and runs that code.',
            explain: [
                'The web server receives the message and passes it to the app. The app works through its list of routes, a little like a receptionist with a list of departments. The code it finds, called a handler, does the work and prepares the reply.',
                'Routes explain why <code>GET /products</code> and <code>POST /products</code> can do completely different things. They also mean that every route is a separate door, and each door needs its own checks.'
            ],
            terms: [
                ['Web server', 'the program that receives requests and sends replies'],
                ['Route', 'a method and path matched to some code'],
                ['Handler', 'the code a route runs'],
                ['Route parameter', 'a part of the path that can vary, such as the 4 in <code>/products/4</code>']
            ],
            watch: { 'scene-routes': 'two requests with the same path but different methods. They end up in different places.' },
            deeper: {
                title: 'what if nothing matches?',
                text: ['The app usually answers 404 Not Found. If the path exists but the method does not, it may answer 405 Method Not Allowed.', 'Developers sometimes leave old or test routes in place. They are not linked from any page, but they still answer anyone who asks.']
            }
        },
        '7.2': {
            title: 'Checking Input on the Server',
            definition: 'Server-side validation means checking that each value is acceptable before the app uses it. It happens where the visitor cannot change it.',
            explain: [
                'In Chapter 6, an order for 500 laptops left the browser after its rule was changed. This is the other half of the story: the order reaches the server, and the server has to decide.',
                'A good check says what <em>is</em> allowed, and refuses everything else. Is it the right type? Is it in the right range? Is it one of the choices we offer? If not, the server answers 400 Bad Request and nothing is saved.'
            ],
            terms: [
                ['Validation', 'checking a value before using it'],
                ['Type', 'the kind of value, such as a whole number'],
                ['Range', 'the smallest and largest values allowed'],
                ['Allow list', 'the complete list of accepted choices']
            ],
            idea: { 'input-check-sim': 'each check catches something the others miss.' },
            deeper: {
                title: 'three questions, not one',
                text: [
                    'Valid input is only the first question. The server must also ask who is sending the request, and whether that person may do this. Section 3.3 and the first <a class="text-cyan-300 underline" href="../authentication/learn/logging-in.html">Authentication lesson</a> cover those two.',
                    'Validation does not make every use of a value safe either. When a value goes into a database query, the query and the value should still be sent separately. The <a class="text-cyan-300 underline" href="../sql-injection/learn/intro-to-sql.html">SQL lessons</a> show how a website fills in a query.'
                ]
            }
        },
        '7.3': {
            title: 'Receiving an Upload',
            definition: 'An upload is a file sent by a visitor for the server to keep. Everything about it, including its name and its stated type, was chosen by the sender.',
            explain: [
                'Profile pictures, homework and invoices all arrive this way. A careful server treats the file like a parcel from a stranger. It checks the size, looks inside to see what it really is, gives it a new name and puts it somewhere safe.',
                'A safe place is one where files are stored and handed out, but never run as programs.'
            ],
            terms: [
                ['File extension', 'the end of a name, such as .jpg. Anyone can change it'],
                ['File signature', 'the first few bytes, which show the real type of many files'],
                ['Size limit', 'the largest file the server accepts']
            ],
            idea: { 'upload-sim': 'a file\'s name is only a claim. The server looks at what is inside.' },
            deeper: {
                title: 'why give it a new name?',
                text: ['Two visitors may both send <code>photo.jpg</code>, and one would replace the other. A name can also contain characters that mean something special to the server. A new random name avoids both problems.', 'Many sites also redraw pictures and save the new copy. This removes extra data hidden in the file, such as the place where a photo was taken.']
            }
        },
        '7.4': {
            title: 'Services Behind the App',
            definition: 'Most apps ask other programs for help. Some are run by the same company, such as a stock system. Others are run by someone else, such as a payment service.',
            explain: [
                'You see one shop, but one order may involve several services. The app sends each of them a request, just as your browser sent one to the app. This time the server is the one asking.',
                'Internal services often trust any request that comes from the app, because visitors cannot reach them directly. So the app must be careful about what it asks for on a visitor\'s behalf.'
            ],
            terms: [
                ['Internal service', 'a program only the company\'s own servers can reach'],
                ['Third-party service', 'a program run by another company'],
                ['API key', 'a secret that proves which app is asking'],
                ['Timeout', 'how long the app waits before giving up']
            ],
            watch: { 'scene-services': 'the browser talks only to the shop. The shop talks to everyone else.' },
            idea: { 'services-sim': 'some helpers are essential and some are not. A good app knows the difference.' },
            deeper: {
                title: 'helpers your browser contacts itself',
                text: ['Some help comes to the page, not to the server. Pictures and scripts may come from a content delivery network, and a "Sign in with..." button sends you to a login provider.', 'Code from outside is part of your app too. If a shared library has a weakness, so does every app that uses it, until the library is updated.']
            }
        },
        '7.5': {
            title: 'Settings and Secrets',
            definition: 'Configuration is the set of values an app needs to run, such as the address of its database. Some of these values are secrets, such as passwords and keys.',
            explain: [
                'Anything sent to the browser can be read by the visitor, so secrets must never go there. They should not be written in the code either. Code is copied, shared and kept for years, and old versions keep old secrets.',
                'Secrets belong in the server\'s settings or in a special store for secrets, where only the running app can read them. If one leaks, it should be replaced, not just deleted.'
            ],
            terms: [
                ['Configuration', 'values that can change without changing the code'],
                ['Secret', 'a password, key or token that gives access'],
                ['Environment variable', 'a named setting given to a program when it starts'],
                ['Rotate', 'to replace a secret with a new one']
            ],
            idea: { 'secrets-sim': 'ask who needs to read it. The visitor? The developers? Only the running app?' },
            deeper: {
                title: 'keys that are meant to be public',
                text: ['Some services give an app two keys. A <em>publishable</em> key may appear in the page and can do very little. The <em>secret</em> key stays on the server. The names look alike, so developers sometimes mix them up.', 'Error pages can leak settings as well. A visitor should see "Something went wrong", while the details go to a log only the team can read.']
            }
        }
    },
    quiz: [
        {
            question: 'An app has a route for <code>GET /products</code>. Someone sends <code>POST /products</code>. What happens?',
            options: [
                ['It is treated separately, because the method is part of the route', 'The app looks for a route that matches both the method and the path.'],
                ['It runs the same code, because the path is the same', 'The path matches, but the method does not.'],
                ['The browser changes it to GET', 'The browser sends the method it was told to send.']
            ]
        },
        {
            question: 'An order arrives with a quantity of -3. Which check should stop it?',
            options: [
                ['A range check', 'It is a whole number, but it is below the smallest quantity allowed.'],
                ['A type check', '-3 is a whole number, so a type check lets it through.'],
                ['A check in the page', 'The visitor can change the page. The server has to decide.']
            ]
        },
        {
            question: 'A visitor uploads <code>cat.jpg</code>. How does the server find out if it is really a picture?',
            options: [
                ['It looks at the contents of the file', 'Many file types can be recognized from their first few bytes.'],
                ['It looks at the .jpg ending', 'Anyone can rename a file.'],
                ['It believes the type stated in the request', 'The sender chooses that too.']
            ]
        },
        {
            question: 'The email service is down when you place an order. What would a well-built shop do?',
            options: [
                ['Take the order and send the email later', 'The email is useful, but the order does not depend on it.'],
                ['Refuse every order until email works', 'That loses sales over something that can wait.'],
                ['Tell the customer the payment failed', 'The payment worked. The message should be true.']
            ]
        },
        {
            question: 'Where does a database password belong?',
            options: [
                ['In the server\'s settings or a store for secrets', 'Only the running app needs to read it.'],
                ['In the app\'s code, so that it is never lost', 'Code is copied and shared, and old versions keep the password.'],
                ['In a script in the page, so the browser can connect', 'Everything in the page can be read by its visitors.']
            ]
        }
    ]
};
