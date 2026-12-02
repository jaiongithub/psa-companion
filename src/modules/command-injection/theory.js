/**
 * Command Injection background: definitions, explanations and quick check.
 * Background knowledge only. Attacks and defenses are taught in the labs.
 */
export const chapter = {
    slug: 'command-injection-background',
    title: 'Shells, Commands and Output',
    passMessage: 'Well done! You now have the background you need. The labs are ready when you are.',
    sections: {
        '1': {
            title: 'What Is a Shell?',
            definition: 'A shell is a text-based program that takes short typed instructions and runs other programs for you.',
            explain: [
                'On your own computer, you usually click icons and menus. Web servers live in data centers with no screens attached, so server programs and administrators give orders using text commands inside a shell such as <code>/bin/sh</code> or <code>bash</code>.',
                'When a terminal shows a leading <code>$</code> symbol, it simply means "ready for your next command"—you do not type the <code>$</code>.'
            ],
            terms: [
                ['Shell', 'a program that reads typed commands and starts tools'],
                ['Command', 'the name of the tool you want to run, such as <code>ls</code> or <code>whoami</code>'],
                ['Terminal', 'the text window where commands and replies appear'],
                ['Working user', 'the account running the program, shown by <code>whoami</code>']
            ],
            watch: { 'scene-shell': 'how clicking a screen button and typing a command ask the computer for the same information.' },
            idea: { 'shell-intro': 'each short command asks the operating system for one clear job.' },
            deeper: {
                title: 'useful everyday commands',
                text: ['On Linux servers, a handful of short words cover most basic checks:'],
                list: [
                    '<code>whoami</code> prints the name of the account running the program.',
                    '<code>pwd</code> prints the folder you are currently in.',
                    '<code>ls</code> lists the files inside a folder.',
                    '<code>cat notes.txt</code> prints the contents of a text file.',
                    '<code>id</code> prints the user number and groups for the current account.'
                ]
            }
        },
        '2': {
            title: 'Commands, Options and Arguments',
            definition: 'A shell line usually starts with a program name, followed by options that adjust how it behaves and arguments that say what to act on.',
            explain: [
                'The shell splits a line wherever it sees spaces. The first word is the program to run, words starting with <code>-</code> are options (also called flags), and the remaining words are arguments.',
                'If an argument itself contains a space, putting quotes around it tells the shell to keep those words together as one piece.'
            ],
            terms: [
                ['Program', 'the first word, naming the tool to start'],
                ['Option (flag)', 'a switch starting with <code>-</code>, such as <code>-c 3</code>'],
                ['Argument', 'a value passed to the tool, such as a file name or address'],
                ['Quotes', 'marks such as <code>"..."</code> that keep spaces together']
            ],
            idea: { 'arg-splitter': 'spaces break text into separate pieces unless quotes hold them together.' },
            deeper: {
                title: 'why Linux ping uses -c',
                text: ['On Windows, <code>ping 127.0.0.1</code> sends four test packets and stops on its own. On Linux, <code>ping</code> keeps sending one packet every second forever until stopped.', 'Adding the option <code>-c 4</code> ("count 4") makes Linux <code>ping</code> send four packets and exit cleanly after a few seconds.']
            }
        },
        '3': {
            title: 'How Server Code Runs a Tool',
            definition: 'Programs can start an external tool in two ways: by handing one full text string to a shell, or by passing the program name and each argument in a separate list.',
            explain: [
                'When code hands a single text string to a shell (for example <code>/bin/sh -c "..."</code> or Python\'s <code>shell=True</code>), the shell reads every special symbol in that string—including operators, pipes, and redirections.',
                'When code passes a list of pieces straight to the operating system without a shell, only the exact tool in position zero runs, and every other piece stays plain text.'
            ],
            terms: [
                ['Shell string', 'one line of text parsed by <code>/bin/sh</code>'],
                ['Argument list', 'an array such as <code>["ping", "-c", "3", host]</code>'],
                ['Special character', 'punctuation such as <code>;</code> or <code>|</code> that tells the shell to do extra work']
            ],
            idea: { 'caller-mode': 'the exact same user text behaves differently depending on whether a shell reads it.' },
            deeper: {
                title: 'watch out for "-c" inside a list',
                text: ['Passing a list does not skip the shell if the first item in the list IS the shell itself: <code>["/bin/sh", "-c", "mail " + address]</code>.', 'Here the operating system runs <code>/bin/sh</code>, and the shell still reads everything inside that third item as shell commands.']
            }
        },
        '4': {
            title: 'Running Commands in Sequence',
            definition: 'Shells use short connecting symbols—such as ;, &&, || and |—to run more than one command on a single line.',
            explain: [
                'Every finished command hands back an <strong>exit code</strong>: <code>0</code> means it succeeded, and any other number means something failed. Connecting symbols use that number to decide what runs next.',
                'A semicolon (<code>;</code>) runs the second command either way. <code>&&</code> runs the second only if the first succeeded (<code>0</code>). <code>||</code> runs the second only if the first failed (non-zero). A pipe (<code>|</code>) sends the first command\'s output into the second command\'s input.'
            ],
            terms: [
                ['Exit code', 'a number from a finished tool: <code>0</code> = success, non-zero = failure'],
                ['<code>;</code>', 'finish the first command, then always run the second'],
                ['<code>&amp;&amp;</code>', 'run the second command only when the first succeeds'],
                ['<code>||</code>', 'run the second command only when the first fails'],
                ['<code>|</code>', 'pipe: connect the first command\'s output to the second\'s input']
            ],
            watch: { 'scene-chain': 'how the exit code (0 or 1) decides whether && or || runs the second command.' },
            idea: { 'operator-lab': 'flipping success to failure reverses which of && and || executes.' },
            deeper: {
                title: 'other ways shells separate commands',
                text: [],
                list: [
                    'A newline character (<code>\\n</code>) ends one command and starts the next, just like pressing Enter.',
                    'A single <code>&amp;</code> starts the first command in the background and moves straight on to the next one without waiting.',
                    'Unlike <code>&amp;&amp;</code> or <code>||</code>, <code>|</code> starts both sides side by side—in practice both tools run.'
                ]
            }
        },
        '5': {
            title: 'Where Output Goes',
            definition: 'By default a command writes its answer to standard output (stdout) and mistakes to standard error (stderr), unless redirected to a file or discarded.',
            explain: [
                'Server code can capture stdout and show it on a page, or send it to <code>/dev/null</code> (Linux\'s black hole) so nothing appears at all.',
                'Inside a shell, the <code>&gt;</code> symbol redirects stdout into a file (creating or overwriting it), while <code>&gt;&gt;</code> adds new lines onto the end without erasing what was already there.'
            ],
            terms: [
                ['stdout', 'standard output: a program\'s normal text result'],
                ['stderr', 'standard error: where error messages go'],
                ['<code>/dev/null</code>', 'a special file that throws away anything written to it'],
                ['<code>&gt;</code> and <code>&gt;&gt;</code>', 'write output to a file (overwrite with <code>&gt;</code>, append with <code>&gt;&gt;</code>)']
            ],
            watch: { 'scene-redirect': 'how the same text result either prints, vanishes into /dev/null, or lands inside a file.' },
            idea: { 'redirect-sim': 'the program does the exact same work; only where its lines go changes.' },
            deeper: {
                title: 'permissions decide where > can write',
                text: ['Redirecting with <code>&gt;</code> creates a file only if the account running the server has write permission in that folder.', 'Public folders are often readable by visitors over HTTP, whereas system folders like <code>/tmp</code> cannot be requested directly by a browser.']
            }
        },
        '6': {
            title: 'Commands Inside Commands',
            definition: 'Command substitution—written $(...) or inside backticks `...`—runs an inner command first and pastes its text result into the outer line.',
            explain: [
                'When a shell sees <code>echo Hello $(whoami)</code>, it pauses the outer <code>echo</code>, runs <code>whoami</code> in a temporary subshell, removes the trailing newline, and inserts the answer right where <code>$(whoami)</code> stood.',
                'Because the substitution finishes before the outer command starts, the outer command sees only the resulting text.'
            ],
            terms: [
                ['Command substitution', 'running an inner command and pasting its output into the outer line'],
                ['<code>$(...)</code>', 'modern style for command substitution; easy to nest'],
                ['Backticks <code>`...`</code>', 'older style that does the same job']
            ],
            watch: { 'scene-subshell': 'the order of steps: inner command runs first, then the outer command runs with the result.' },
            idea: { 'subshell-sim': 'step one swaps $(...) for plain text before step two ever starts.' },
            deeper: {
                title: 'spaces inside a substituted value',
                text: ['If an inner command outputs a single word without spaces (such as a username or host name), it fits cleanly inside one argument or web address.', 'If it outputs multiple lines or spaces, the shell splits those words on spaces unless surrounded by quotes.']
            }
        },
        '7': {
            title: 'Waiting vs. Background Tasks',
            definition: 'When a server waits for a command to finish before replying, the browser waits too. When a server hands the task to a background worker, the HTTP reply comes back right away.',
            explain: [
                'With <strong>synchronous</strong> work, every extra second the tool takes adds directly to how long the browser\'s spinner turns.',
                'With <strong>asynchronous</strong> (background) work, the server accepts the form, hands the job to a queue or worker thread, and sends <code>200 OK</code> in milliseconds—even if the background command takes ten seconds.'
            ],
            terms: [
                ['Synchronous', 'the web server waits until the tool finishes before replying'],
                ['Asynchronous', 'the web server replies immediately while a worker finishes later'],
                ['Response time', 'how many milliseconds pass between sending a request and receiving the reply']
            ],
            idea: { 'wait-async-sim': 'the same 4-second task delays the response only when the server waits.' },
            deeper: {
                title: 'why websites use background queues',
                text: ['Sending emails, resizing videos, and generating large PDFs can take seconds. Websites hand those tasks to background workers so visitors are not stuck staring at a loading page.']
            }
        },
        '8': {
            title: 'How Servers Look Up Domain Names',
            definition: 'When a tool on a server needs to find another computer by name, it asks DNS—the internet\'s domain directory—and that lookup reaches the domain\'s owner.',
            explain: [
                'Tools such as <code>nslookup</code>, <code>dig</code>, and <code>host</code> translate a readable name like <code>shop.example</code> into an IP number. Even if a firewall blocks the server from loading web pages directly, internal networks usually allow DNS lookups.',
                'Every subdomain request (for example <code>alice.shop.example</code>) travels to the DNS server responsible for <code>shop.example</code>, which records the exact subdomain asked for.'
            ],
            terms: [
                ['DNS lookup', 'asking the domain directory for a name\'s IP address'],
                ['Subdomain', 'a label placed in front of a domain, such as <code>team.shop.example</code>'],
                ['DNS log', 'the record kept by a domain\'s DNS server of names looked up']
            ],
            watch: { 'scene-dns-async': 'even after the web page replies right away, the background worker still sends a DNS lookup outside.' },
            idea: { 'dns-lookup-sim': 'looking up any subdomain sends that exact label to the domain\'s DNS log.' },
            deeper: {
                title: 'rules for domain labels',
                text: ['Each label between dots in a domain name may contain letters, digits and hyphens, must have no spaces or line breaks, and can be at most 63 characters long.']
            }
        }
    },
    quiz: [
        {
            question: 'What does a shell such as <code>/bin/sh</code> do when given a command string?',
            options: [
                ['Reads the text, interprets spaces and special symbols, and starts the requested programs', 'Draws icons and buttons in the browser'],
                ['Encrypts passwords before storing them in a database', 'Only checks spelling without running anything'],
            ]
        },
        {
            question: 'A Linux command finishes with exit code <code>1</code> (failure). With <code>cmd1 || cmd2</code>, what happens?',
            options: [
                ['<code>cmd2</code> runs, because <code>||</code> runs the second command when the first fails', '<code>cmd2</code> is skipped because <code>cmd1</code> failed'],
                ['Both commands crash without starting', '<code>cmd1</code> repeats forever']
            ]
        },
        {
            question: 'Why does passing a list like <code>["ping", "-c", "3", host]</code> directly (without a shell) differ from a shell string?',
            options: [
                ['Only <code>ping</code> runs, and symbols such as <code>;</code> inside <code>host</code> stay plain text instead of starting another command', 'A list automatically skips every argument after the first'],
                ['A list sends the command over DNS instead of running it locally', 'There is no difference; both start <code>/bin/sh</code>']
            ]
        },
        {
            question: 'What does <code>whoami &gt; notes.txt</code> do inside a shell?',
            options: [
                ['Writes the output of <code>whoami</code> into <code>notes.txt</code> instead of printing it to the screen', 'Checks whether the file <code>notes.txt</code> is larger than <code>whoami</code>'],
                ['Runs <code>notes.txt</code> as a program first', 'Throws the output away into <code>/dev/null</code>']
            ]
        },
        {
            question: 'In <code>echo Result: $(whoami)</code>, which part runs first?',
            options: [
                ['<code>whoami</code> runs first inside <code>$(...)</code>, and its text replaces <code>$(whoami)</code> before <code>echo</code> runs', '<code>echo</code> prints the literal letters <code>$(whoami)</code> first'],
                ['Both run at random times with no link between them', 'The shell deletes everything inside parentheses']
            ]
        },
        {
            question: 'A web server runs a 5-second command in a background worker and replies immediately. How long does the browser wait?',
            options: [
                ['A few milliseconds, because the server sent the HTTP response without waiting for the worker', '5 full seconds, because HTTP always waits for background workers'],
                ['It waits until the user runs <code>nslookup</code>', 'The browser automatically cancels the page']
            ]
        }
    ]
};
