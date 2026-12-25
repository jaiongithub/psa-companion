/**
 * Site Map
 * Every module and chapter that the header menu (site-nav.js) can jump to.
 * A new module or chapter needs a line here. Addresses are relative to the site's main folder.
 */
import { FOUNDATION_CHAPTERS } from './foundations-progress.js?v=20261225b';
import { AUTH_CRASH_CHAPTERS } from '../modules/authentication/learn/assets/js/auth-crash-progress.js?v=20261204b';
import { SQL_CRASH_CHAPTERS } from '../modules/sql-injection/learn/assets/js/sql-crash-progress.js?v=20261204a';

const inFolder = (folder, chapters) => chapters.map(ch => ({ number: ch.number, title: ch.title, page: `${folder}/${ch.page}` }));
const sections = (page, prefix, titles) => titles.map((title, i) => ({ number: i + 1, title, page: `${page}#${prefix}-${i + 1}` }));
const labs = slug => ({ title: 'Labs', page: `module.html?module=${slug}&lab=1` });

export const SITE_MAP = [
    {
        slug: 'web-fundamentals',
        name: 'Web Fundamentals',
        chapters: inFolder('src/modules/web-fundamentals', FOUNDATION_CHAPTERS)
    },
    {
        slug: 'path-traversal',
        name: 'Path Traversal',
        overview: { title: 'Files, Folders and Paths', page: 'learn.html' },
        chapters: sections('learn.html', 'topic', [
            'Files, Folders and the Tree', 'Reading a Path', 'Moving Around with . and ..',
            'How a Website Delivers a Picture', 'How Code Builds a Path', 'Many Spellings, One File',
            'How Programs Check and Change Text', 'Decoding Happens in Layers', 'Where Text Ends'
        ]),
        labs: labs('path-traversal')
    },
    {
        slug: 'command-injection',
        name: 'Command Injection',
        overview: { title: 'Shells, Commands and Output', page: 'learn-command-injection.html' },
        chapters: sections('learn-command-injection.html', 'sec', [
            'What Is a Shell?', 'Commands, Options and Arguments', 'How Server Code Runs a Tool',
            'Running Commands in Sequence', 'Where Output Goes', 'Commands Inside Commands',
            'Waiting vs. Background Tasks', 'How Servers Look Up Domain Names'
        ]),
        labs: labs('command-injection')
    },
    {
        slug: 'authentication',
        name: 'Authentication',
        overview: { title: 'All chapters', page: 'learn-authentication.html' },
        chapters: inFolder('src/modules/authentication/learn', AUTH_CRASH_CHAPTERS),
        labs: labs('authentication')
    },
    {
        slug: 'sql-injection',
        name: 'SQL Injection',
        overview: { title: 'All chapters', page: 'learn-sql-injection.html' },
        chapters: inFolder('src/modules/sql-injection/learn', SQL_CRASH_CHAPTERS)
    }
];
