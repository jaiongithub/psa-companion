/** Chapter 8 content: definitions, explanations and quick check */
export const chapter = {
    number: 8,
    slug: 'where-things-go-wrong',
    title: 'Where Things Can Go Wrong',
    passMessage: 'Well done! That was the last quick check in Web Fundamentals.',
    sections: {
        '8.1': {
            title: 'The Map',
            definition: 'A web app is a set of parts that pass messages to each other. Drawing them as a map shows every place where a message enters.',
            explain: [
                'You have met all of these parts already. Testers often begin by drawing a map like this one for the app in front of them. It tells them what there is to test, and stops them from missing a part.',
                'The security word for all the places where input can enter is the <strong>attack surface</strong>. A smaller surface is easier to protect.'
            ],
            terms: [
                ['Attack surface', 'every place where someone outside can send something in'],
                ['Entry point', 'one of those places, such as a search box or an upload form']
            ],
            idea: { 'map-sim': 'if you cannot explain a part in one sentence, follow its link.' }
        },
        '8.2': {
            title: 'What Did the App Trust?',
            definition: 'Most web weaknesses have the same cause: the app trusted something that it should have checked.',
            explain: [
                'The names of weaknesses are many, but the question behind them is short. When you study a new one, ask: what did the app trust, and who could change it?'
            ],
            terms: [
                ['Weakness', 'a mistake in the way an app was designed, written or set up'],
                ['Vulnerability', 'a weakness that someone can use to cause harm'],
                ['Trust boundary', 'the line between what you control and what you do not']
            ],
            deeper: {
                title: 'where is the trust boundary?',
                text: ['In a web app, the clearest boundary is between the browser and the server. Everything that crosses it from the browser side needs checking.', 'There are others. Data that comes back from another company\'s service crosses a boundary too, and so does a value saved in the database months ago by a visitor.']
            }
        },
        '8.3': {
            title: 'Find the Weak Points',
            definition: 'Finding weak points means looking at each part of the map and asking what could be trusted by mistake there.',
            explain: [
                'Here are seven short reports about a shop. Each describes something that went wrong. Decide which part of the map should have checked, and mark it.',
                'You do not need to know the name of any attack. The parts and the question from the last section are enough.'
            ],
            idea: { 'weak-points-sim': 'ask where the mistake was made, not where the damage was seen.' }
        }
    },
    quiz: [
        {
            question: 'What is an app\'s attack surface?',
            options: [
                ['Every place where someone outside can send something in', 'Search boxes, forms, cookies, uploads and APIs are all part of it.'],
                ['The part of the page a visitor can see', 'Much of it is not on the screen, such as cookies and APIs.'],
                ['The list of attacks used so far', 'The surface is where input can enter, whether or not anyone has attacked.']
            ]
        },
        {
            question: 'Which question gets to the cause of most web weaknesses?',
            options: [
                ['What did the app trust that it should have checked?', 'Input, identity and setup can all be trusted by mistake.'],
                ['Which programming language was used?', 'The same mistakes appear in every language.'],
                ['How many visitors does the app have?', 'Small apps have the same weaknesses as large ones.']
            ]
        },
        {
            question: 'An app is installed, and nobody changes its default admin password. What kind of problem is this?',
            options: [
                ['A setup problem', 'The code may be fine. The way it was installed is not.'],
                ['An input problem', 'Nothing unusual was typed. The password was simply never changed.'],
                ['A browser problem', 'The browser did its job. The weak point is on the server.']
            ]
        },
        {
            question: 'You change the order number in an address and see another customer\'s order. What did the server forget?',
            options: [
                ['To check whether you are allowed to see that order', 'It knew who you were, but did not ask whether the order was yours.'],
                ['To check that the number is a number', 'It was a perfectly good number. It just was not yours.'],
                ['To use https', 'https protects messages on the way. It does not decide who may see what.']
            ]
        }
    ]
};
