/**
 * Foundations Progress
 * Remembers which Web Application Fundamentals checkpoints the learner has passed.
 */

const STORAGE_KEY = 'psa_companion_v1_web-fundamentals';

export const FOUNDATION_CHAPTERS = [
    { slug: 'web-app-overview', number: 1, title: 'Web App Overview', page: 'learn-web-app-overview.html' },
    { slug: 'url-anatomy', number: 2, title: 'URL Anatomy', page: 'learn-url-anatomy.html' },
    { slug: 'http-protocol', number: 3, title: 'HTTP Protocol', page: 'learn-http-protocol.html' },
    { slug: 'cookies-sessions', number: 4, title: 'Cookies & Sessions', page: 'learn-cookies-sessions.html' },
    { slug: 'security-headers', number: 5, title: 'Security Headers', page: 'learn-security-headers.html' }
];

/** Part 2 has its own count, so finishing the first five chapters still completes Part 1. */
export const PART_TWO_CHAPTERS = [
    { slug: 'inside-the-browser', number: 6, title: 'Inside the Browser', page: 'learn-inside-the-browser.html' },
    { slug: 'behind-the-server', number: 7, title: 'Behind the Server', page: 'learn-behind-the-server.html' },
    { slug: 'where-things-go-wrong', number: 8, title: 'Where Things Can Go Wrong', page: 'learn-where-things-go-wrong.html' }
];

// Used when localStorage is unavailable, so progress still works within the page.
let memory = {};

function readPassed() {
    try {
        return { ...memory, ...(JSON.parse(localStorage.getItem(STORAGE_KEY))?.passed || {}) };
    } catch (e) {
        return { ...memory };
    }
}

export function isChapterPassed(slug) {
    return readPassed()[slug] === true;
}

export function getRemainingChapters(chapters = FOUNDATION_CHAPTERS) {
    const passed = readPassed();
    return chapters.filter(ch => passed[ch.slug] !== true);
}

export function markChapterPassed(slug) {
    memory = { ...readPassed(), [slug]: true };
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ passed: memory }));
    } catch (e) {
        console.warn('Could not persist foundations progress:', e);
    }
}

/** On return visits, show that this chapter's checkpoint was already passed. */
export function showSavedCheckpoint(slug, badgeId) {
    const badge = document.getElementById(badgeId);
    if (!badge || !isChapterPassed(slug)) return;
    badge.textContent = '✓ Checkpoint passed';
    badge.className = 'px-2.5 py-1 rounded text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';
}
