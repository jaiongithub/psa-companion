/**
 * SQL Crash Course Progress
 * Tracks completed chapters across the 9-part SQL Foundations crash course.
 */

const STORAGE_KEY = 'psa_companion_v1_sql-crash-course';

export const SQL_CRASH_CHAPTERS = [
    { slug: 'intro-to-sql', number: 1, title: 'Introduction to SQL', page: 'intro-to-sql.html' },
    { slug: 'picking-rows', number: 2, title: 'Picking the rows you want', page: 'picking-rows.html' },
    { slug: 'sorting-results', number: 3, title: 'Sorting and trimming results', page: 'sorting-results.html' },
    { slug: 'stacking-results', number: 4, title: 'Stacking results together', page: 'stacking-results.html' },
    { slug: 'working-with-text', number: 5, title: 'Working with text', page: 'working-with-text.html' },
    { slug: 'questions-inside-questions', number: 6, title: 'Questions inside questions', page: 'questions-inside-questions.html' },
    { slug: 'many-databases', number: 7, title: 'One language, many databases', page: 'many-databases.html' },
    { slug: 'connecting-data', number: 8, title: 'Connecting and summarising data', page: 'connecting-data.html' },
    { slug: 'input-travels', number: 9, title: 'How your input travels', page: 'input-travels.html' }
];

const ALLOWED_SLUGS = new Set(SQL_CRASH_CHAPTERS.map((c) => c.slug));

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

export function getChapterSlugFromPath(pathname = window.location.pathname) {
    const file = String(pathname || '').split('/').pop() || '';
    const candidate = file.endsWith('.html') ? file.slice(0, -5) : file;
    return ALLOWED_SLUGS.has(candidate) ? candidate : null;
}

export function isSqlChapterDone(slug) {
    return ALLOWED_SLUGS.has(slug) && readDone()[slug] === true;
}

export function markSqlChapterDone(slug) {
    if (!ALLOWED_SLUGS.has(slug)) return;
    const next = { ...readDone(), [slug]: true };
    memoryDone = next;
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ done: next }));
    } catch (e) {
        console.warn('Could not persist SQL crash course progress:', e);
    }
}

export function getCompletedSqlChapters() {
    const done = readDone();
    return SQL_CRASH_CHAPTERS.filter((ch) => done[ch.slug] === true);
}

export function getNextChapter(slug) {
    const idx = SQL_CRASH_CHAPTERS.findIndex((ch) => ch.slug === slug);
    if (idx < 0 || idx >= SQL_CRASH_CHAPTERS.length - 1) return null;
    return SQL_CRASH_CHAPTERS[idx + 1];
}
