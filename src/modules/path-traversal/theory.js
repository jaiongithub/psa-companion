/**
 * Path Traversal background: definitions, explanations and quick check.
 * Background knowledge only. Attacks and defenses are taught in the labs.
 */
export const chapter = {
    slug: 'path-traversal-background',
    title: 'Files, Folders and Paths',
    passMessage: 'Well done! You now have the background you need. The labs are ready when you are.',
    sections: {
        '1': {
            title: 'Files, Folders and the Tree',
            definition: 'A file system is the way a computer organizes its files. Files live in folders (also called directories), and folders can hold other folders.',
            explain: [
                'On Linux, which runs most web servers, everything sits under one top folder called the <strong>root</strong>, written <code>/</code>. Drawn on paper, the folders look like an upside-down tree.',
                'Certain folders have the same job on almost every Linux computer, so people who work with servers soon know them by heart.'
            ],
            terms: [
                ['Directory', 'another word for folder'],
                ['Root', 'the top folder, written <code>/</code>'],
                ['Parent', 'the folder that contains this one'],
                ['Subfolder', 'a folder inside another folder']
            ],
            watch: { 'scene-tree': 'the route from the root to one picture. There is exactly one in this tree.' },
            idea: { 'folder-tour': 'each main folder has its own job.' },
            deeper: {
                title: 'what is in /etc/passwd?',
                text: [
                    'Despite its name, it normally holds no passwords. It is a plain text list of the accounts on the computer, one per line, with parts separated by colons:',
                    '<code class="block p-3 rounded-lg bg-slate-900 text-emerald-300 font-mono">maya:x:1000:1000:Maya:/home/maya:/bin/bash</code>',
                    'From left to right: account name, an x where the password used to be, user number, group number, a description, the home folder, and the program that starts at sign-in. Every account can read this file, because many programs need to turn user numbers into names.'
                ]
            }
        },
        '2': {
            title: 'Reading a Path',
            definition: 'A path is text that says where a file is. It lists the folders to go through, separated by slashes.',
            explain: [
                'An <strong>absolute path</strong> starts with <code>/</code>. It begins at the root, so it means the same thing everywhere. A <strong>relative path</strong> does not start with <code>/</code>. It begins at the folder you are working in now, so its meaning depends on where you are.',
                'It is like an address. "12 Hill Road, Pune, India" works from anywhere. "Two doors down" only makes sense if we know where you are standing.'
            ],
            terms: [
                ['Absolute path', 'starts at the root'],
                ['Relative path', 'starts at the current folder'],
                ['Working directory', 'the folder a program is in now'],
                ['Extension', 'the ending of a name, such as <code>.png</code>']
            ],
            idea: { 'path-reader': 'look at the first character. It tells you where the path begins.' },
            deeper: {
                title: 'Linux and Windows write paths differently',
                text: ['The idea is the same on both systems. The spelling is not:'],
                list: [
                    'Linux separates folders with <code>/</code>. Windows uses <code>\\</code>, and most Windows programs accept <code>/</code> too.',
                    'Linux has one root, <code>/</code>. Windows has one for each drive, such as <code>C:\\</code>.',
                    'On Linux <code>Cat.png</code> and <code>cat.png</code> are normally two different files. On Windows they are normally the same one.',
                    'On Linux <code>\\</code> is an ordinary character that can be part of a name. It does not separate folders.',
                    'An extension is only part of the name. Renaming a picture to <code>.txt</code> does not change what is inside it.'
                ]
            }
        },
        '3': {
            title: 'Moving Around with . and ..',
            definition: 'In a path, one dot (.) means "this folder" and two dots (..) mean "the parent folder".',
            explain: [
                'The computer reads a path from left to right, one piece at a time. A folder name moves down into that folder. <code>..</code> moves up one level, and <code>.</code> stays where it is.',
                'The root has no folder above it, so on Linux <code>..</code> at the root simply stays at the root. There is no error.'
            ],
            terms: [
                ['<code>.</code>', 'this folder'],
                ['<code>..</code>', 'the parent folder, one level up'],
                ['<code>/</code>', 'the separator, and the root when it comes first']
            ],
            watch: { 'scene-walk': 'what happens when there is nothing left to climb.' },
            idea: { 'folder-walker': 'a path is a list of moves, done one after another.' },
            deeper: {
                title: 'small rules worth knowing',
                text: [],
                list: [
                    'Repeated slashes count as one, so <code>/home//maya</code> is the same as <code>/home/maya</code>.',
                    'Every folder on the way must exist. <code>photos/nowhere/../cat.png</code> fails on Linux, even though it goes straight back up.',
                    'A slash after a file name fails too, because it asks for a folder.',
                    'Three dots have no special meaning. <code>...</code> is an ordinary name.'
                ]
            }
        },
        '4': {
            title: 'How a Website Delivers a Picture',
            definition: 'To deliver a file, a server reads it from its disk and sends the contents in a response. The address can be matched to a file directly, or a program can choose the file.',
            explain: [
                'With a direct match, <code>/images/218.png</code> is looked up inside the site\'s folder. With a program, the address may look like <code>/image?filename=218.png</code>. The program takes the value <code>218.png</code>, adds it to a folder it knows, and opens the result.',
                'The server also sends a <strong>Content-Type</strong> that says what the file is. The browser uses it to decide how to show what arrived.'
            ],
            terms: [
                ['Web root', 'the folder a site serves files from'],
                ['Parameter', 'a named value in the request, such as <code>filename</code>'],
                ['Content-Type', 'the label saying what kind of content was sent'],
                ['Handler', 'the piece of code that answers a request']
            ],
            watch: { 'scene-image': 'how a name in the address becomes a full path on the server\'s disk.' },
            idea: { 'picture-shop': 'a response is only bytes with a label, and the browser shows them as the label says.' },
            deeper: {
                title: 'why not always match directly?',
                text: ['A program in the middle can do extra work, such as checking who is asking, counting downloads, resizing a picture, or fetching it from other storage.', 'You will meet the same pattern with many names: <code>file</code>, <code>path</code>, <code>doc</code>, <code>page</code>, <code>template</code>, <code>download</code>.']
            }
        },
        '5': {
            title: 'How Code Builds a Path',
            definition: 'Programs often build a full path from two parts: a folder they already know, and a name that arrives later.',
            explain: [
                'The simplest way is to glue the two pieces of text together. Nothing is checked or tidied, so a forgotten slash produces the wrong path.',
                'Most languages also have a <strong>join</strong> function that adds the slash. These functions do not all agree. When the second part starts with <code>/</code>, some keep the first part, and others treat the second as an absolute path and drop the first.'
            ],
            terms: [
                ['Concatenation', 'gluing pieces of text together'],
                ['Join', 'combining parts using path rules'],
                ['Base folder', 'the first part, chosen by the program']
            ],
            idea: { 'join-sim': 'the same two parts can give different paths, depending on the function.' },
            deeper: {
                title: 'the functions compared',
                text: ['With <code>/home/maya</code> and <code>/pets/cat.png</code>:'],
                list: [
                    'Glue: <code>/home/maya/pets/cat.png</code>.',
                    'Python <code>os.path.join</code>: <code>/pets/cat.png</code>. It does not tidy <code>..</code>.',
                    'Node.js <code>path.join</code>: <code>/home/maya/pets/cat.png</code>. It tidies <code>..</code>.',
                    'Node.js <code>path.resolve</code>: <code>/pets/cat.png</code>. It tidies <code>..</code> and always gives an absolute path.'
                ]
            }
        },
        '6': {
            title: 'Many Spellings, One File',
            definition: 'Different paths can lead to the same file. The one tidy, absolute spelling, with no dots or shortcuts left, is called the canonical path.',
            explain: [
                '<code>/home/maya/cat.png</code> and <code>/home/./maya/photos/../cat.png</code> look different as text, but they can open the same file. A program that compares text sees two things. The operating system finds one.',
                'There are two ways to tidy. <strong>Normalizing</strong> works on the text alone. <strong>Resolving</strong> asks the disk, so it also follows shortcuts called symbolic links. The answers can differ.'
            ],
            terms: [
                ['Canonical path', 'the one final spelling'],
                ['Normalize', 'tidy the text, without looking at the disk'],
                ['Resolve', 'follow the real folders and links'],
                ['Symbolic link', 'a shortcut that points to another place']
            ],
            idea: { 'spelling-sim': 'compare where two paths end, not how they look.' },
            deeper: {
                title: 'names to look for in code',
                text: ['Text only: Python <code>os.path.normpath</code>, Node.js <code>path.normalize</code>, Go <code>filepath.Clean</code>.', 'Asks the disk: Python <code>os.path.realpath</code>, Node.js <code>fs.realpath</code>, PHP <code>realpath</code>, Java <code>Path.toRealPath</code>.']
            }
        },
        '7': {
            title: 'How Programs Check and Change Text',
            definition: 'Programs use small text functions to look inside text or change it, such as contains, starts with, ends with and replace.',
            explain: [
                'Each function answers one narrow question. "Starts with" looks only at the beginning, and "ends with" only at the end. Neither says anything about the rest.',
                '"Replace" reads from left to right and writes a new text. Usually it goes through once and does not look again at what it wrote.'
            ],
            terms: [
                ['Prefix', 'the beginning of a text'],
                ['Suffix', 'the end of a text'],
                ['Single pass', 'going through the text once'],
                ['Recursive', 'repeating until nothing changes']
            ],
            idea: { 'text-tools': 'a function tells you only what it was made to look at.' },
            deeper: {
                title: 'one pass or many?',
                text: ['Remove <code>ab</code> from <code>aabb</code> in a single pass. The function finds <code>ab</code> in the middle and takes it out. What remains is <code>a</code> and <code>b</code>, side by side: a new <code>ab</code>. A second pass would remove that too.', 'Languages differ: in JavaScript, <code>replace</code> with plain text changes only the first match, while <code>replaceAll</code> changes every match. Both are still one pass.']
            }
        },
        '8': {
            title: 'Decoding Happens in Layers',
            definition: 'URL decoding turns codes such as %20 back into characters. Each program that handles a request may do it, or may leave it to another.',
            explain: [
                'A code is a percent sign and two hexadecimal digits. Because <code>%</code> itself has this job, a real percent sign is sent as <code>%25</code>. So <code>%2520</code> decodes to <code>%20</code>, and decoding that again gives a space.',
                'A request often passes through several programs. Most web frameworks decode values once, before your code sees them. If a later program decodes again, the text can change a second time.'
            ],
            terms: [
                ['Percent-encoding', 'writing a character as % and two digits'],
                ['Hexadecimal', 'counting with 0 to 9 and A to F'],
                ['Decode', 'turn the codes back into characters'],
                ['Layer', 'one program in the chain that handles a request']
            ],
            watch: { 'scene-decode': 'the same name after one layer, and after two.' },
            idea: { 'decode-sim': 'what a text means depends on how many times it has been decoded.' },
            deeper: {
                title: 'codes you will meet in paths',
                text: [],
                list: [
                    '<code>%2E</code> is a dot and <code>%2F</code> is a slash.',
                    '<code>%5C</code> is a backslash.',
                    '<code>%25</code> is the percent sign itself.',
                    'Small and capital letters mean the same: <code>%2f</code> is <code>%2F</code>.'
                ]
            }
        },
        '9': {
            title: 'Where Text Ends',
            definition: 'A program must know where a piece of text stops. Some languages store its length. Others, such as C, put a zero byte after the last character.',
            explain: [
                'Text in memory is a row of bytes. A language that stores the length reads exactly that many. A language that uses a <strong>zero byte</strong> reads until it finds one, and ignores whatever follows.',
                'One program is often made of both kinds. Code written in PHP or Python counts, while the operating system functions underneath were written for C and stop at zero.'
            ],
            terms: [
                ['Byte', 'a number from 0 to 255 held in memory'],
                ['Zero byte', 'the byte with value 0, also called the null byte'],
                ['<code>%00</code>', 'the zero byte written as a URL code'],
                ['Null-terminated', 'ending at the first zero byte']
            ],
            watch: { 'scene-memory': 'two ways of reading exactly the same row of bytes.' },
            idea: { 'text-end': 'both readers are right by their own rules, yet they see different text.' },
            deeper: {
                title: 'is the zero the digit 0?',
                text: ['No. The digit 0 that you type is stored as the byte 48. The zero byte has the value 0 and no visible shape.', 'Because the two ways of reading can disagree, modern languages usually refuse to open a path that contains a zero byte. PHP has done so since version 5.3.4.']
            }
        }
    },
    quiz: [
        {
            question: 'You are in <code>/home/maya/photos</code>. Where does <code>../notes.txt</code> lead?',
            options: [
                ['<code>/home/maya/notes.txt</code>', 'Up one level to maya, then notes.txt.'],
                ['<code>/home/maya/photos/notes.txt</code>', 'That would be ./notes.txt. Two dots go up first.'],
                ['<code>/home/notes.txt</code>', 'That is one level too high. Count the moves again.']
            ]
        },
        {
            question: 'You are at the root <code>/</code> on Linux and go to <code>..</code>. Where are you?',
            options: [
                ['Still at the root', 'There is no folder above it, so you stay.'],
                ['Nowhere, because it is an error', 'Linux does not report an error here.'],
                ['In the last folder you visited', 'Two dots mean the parent folder, not the previous one.']
            ]
        },
        {
            question: 'What does Python\'s <code>os.path.join("/home/maya", "/pets/cat.png")</code> give?',
            options: [
                ['<code>/pets/cat.png</code>', 'The second part is absolute, so the first is dropped.'],
                ['<code>/home/maya/pets/cat.png</code>', 'Gluing would give that. Python\'s join treats a leading slash differently.'],
                ['<code>/home/maya//pets/cat.png</code>', 'Join does not keep both parts here.']
            ]
        },
        {
            question: 'A check says a path starts with <code>/home/maya/</code>. What do you know for certain?',
            options: [
                ['Only what its first characters are', 'The check looks at the beginning and nothing else.'],
                ['The file is inside /home/maya', 'The check did not look at the rest of the text.'],
                ['The file exists', 'A text check never looks at the disk.']
            ]
        },
        {
            question: 'What is <code>%2520</code> after it has been decoded once?',
            options: [
                ['<code>%20</code>', '%25 becomes a percent sign, and 20 is left as it was.'],
                ['A space', 'That takes a second decode.'],
                ['<code>2520</code>', 'The percent sign does not just disappear.']
            ]
        },
        {
            question: 'Memory holds <code>CAT</code>, a zero byte, then <code>DOG</code>. What does code that stops at a zero byte read?',
            options: [
                ['CAT', 'It stops at the zero and never sees DOG.'],
                ['CAT and DOG together', 'Code that counts the length would see all of it.'],
                ['DOG', 'Reading begins at the start, not after the zero.']
            ]
        }
    ]
};
