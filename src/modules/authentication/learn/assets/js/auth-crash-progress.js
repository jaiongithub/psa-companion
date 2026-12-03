/**
 * Authentication Crash Course Progress
 * Tracks completed chapters across the 6-part Authentication Foundations crash course.
 */

const STORAGE_KEY = 'psa_companion_v1_auth-crash-course';

export const AUTH_CRASH_CHAPTERS = [
    { slug: 'logging-in', number: 1, title: 'Logging in, end to end', page: 'logging-in.html' },
    { slug: 'staying-signed-in', number: 2, title: 'Staying signed in', page: 'staying-signed-in.html' },
    { slug: 'passwords-safe', number: 3, title: 'Keeping passwords safe', page: 'passwords-safe.html' },
    { slug: 'reading-replies', number: 4, title: 'Reading a reply closely', page: 'reading-replies.html' },
    { slug: 'extra-locks', number: 5, title: 'Extra locks on the door', page: 'extra-locks.html' },
    { slug: 'resets-forms', number: 6, title: 'Resets and protected forms', page: 'resets-forms.html' }
];

const ALLOWED_SLUGS = new Set(AUTH_CRASH_CHAPTERS.map((c) => c.slug));

let memoryDone = {};

function readDone() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw)?.done : null;
        const result = { ...memoryDone };
        if (parsed && typeof parsed === 'object') {
            for (const slug of ALLOWED_SLUGS) {
                if (Object.hasOwn(parsed, slug) && parsed[slug] === true) {
                    result[slug] = true;
                }
            }
        }
        return result;
    } catch (e) {
        return { ...memoryDone };
    }
}

export function getAuthChapterSlugFromPath(pathname = window.location.pathname) {
    const file = String(pathname || '').split('/').pop() || '';
    const candidate = file.endsWith('.html') ? file.slice(0, -5) : file;
    return ALLOWED_SLUGS.has(candidate) ? candidate : null;
}

export function isAuthChapterDone(slug) {
    return ALLOWED_SLUGS.has(slug) && readDone()[slug] === true;
}

export function markAuthChapterDone(slug) {
    if (!ALLOWED_SLUGS.has(slug)) return;
    const next = { ...readDone(), [slug]: true };
    memoryDone = next;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: next }));
    } catch (e) {
        console.warn('Could not persist Authentication crash course progress:', e);
    }
}

export function getCompletedAuthChapters() {
    const done = readDone();
    return AUTH_CRASH_CHAPTERS.filter((ch) => done[ch.slug] === true);
}

export function getNextAuthChapter(slug) {
    const idx = AUTH_CRASH_CHAPTERS.findIndex((ch) => ch.slug === slug);
    if (idx < 0 || idx >= AUTH_CRASH_CHAPTERS.length - 1) return null;
    return AUTH_CRASH_CHAPTERS[idx + 1];
}
