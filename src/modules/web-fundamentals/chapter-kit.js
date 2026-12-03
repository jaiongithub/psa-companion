/**
 * Chapter Kit
 * Turns a page's content file (such as theory/chapter-N.js) into the parts every chapter shares:
 * definitions and explanations, "Go deeper" notes, a printable summary and the quick check.
 * Content files are written by us, so their text may contain simple HTML such as <code>.
 */
import { renderCompanionSvg } from '../../../assets/motion-graphics/cyber-companion.js?v=20261201a';
import { markChapterPassed, showSavedCheckpoint } from '../../core/foundations-progress.js?v=20261201a';

const BADGE_ID = 'chapter-quiz-badge';
const SCORE_LOOK = 'px-2.5 py-1 rounded text-xs font-mono font-bold whitespace-nowrap bg-slate-800 text-slate-300 border border-slate-700';
const CODE_LOOK = '[&_code]:font-mono [&_code]:text-cyan-300 [&_code]:break-words';
const PASSED_LOOK = 'px-2.5 py-1 rounded text-xs font-mono font-bold whitespace-nowrap bg-emerald-500/20 text-emerald-300 border border-emerald-500/40';

/** chapter.number is optional: pages outside Web Fundamentals have only a title. */
const fullTitle = chapter => (chapter.number ? `Chapter ${chapter.number}: ${chapter.title}` : chapter.title);

export function startChapter(chapter, { onPass = () => {} } = {}) {
    document.getElementById('byte-hero-host').innerHTML = renderCompanionSvg({ mood: 'briefing', width: 90, height: 100 });

    const bar = document.getElementById('reading-progress-bar');
    window.addEventListener('scroll', () => {
        const doc = document.documentElement;
        bar.style.width = `${(doc.scrollTop / (doc.scrollHeight - doc.clientHeight)) * 100}%`;
    });

    Object.entries(chapter.sections).forEach(([id, section]) => renderSection(id, section));
    renderSummary(document.getElementById('chapter-summary'), chapter);
    new ChapterQuiz(document.getElementById('chapter-quiz'), chapter, onPass);
}

// =====================================================================
// Theory
// =====================================================================

const termList = terms => `
    <dl class="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
        ${terms.map(([term, meaning]) => `<div><dt class="inline font-semibold text-white">${term}</dt><dd class="inline text-slate-300">: ${meaning}</dd></div>`).join('')}
    </dl>`;

function renderSection(id, { definition, explain, terms, watch = {}, idea = {}, deeper }) {
    const host = document.querySelector(`[data-theory="${id}"]`);
    host.className = `space-y-4 text-sm leading-relaxed ${CODE_LOOK}`;
    host.innerHTML = `
        <div class="p-4 rounded-r-xl border-l-4 border-emerald-400 bg-emerald-950/30">
            <div class="text-xs font-semibold text-emerald-300 mb-1">Definition</div>
            <p class="text-base text-white">${definition}</p>
        </div>
        ${explain.map(text => `<p class="text-slate-300">${text}</p>`).join('')}
        ${terms ? `<div class="p-4 rounded-xl bg-slate-950 border border-slate-800"><div class="text-xs font-semibold text-slate-400 mb-2">Key terms</div>${termList(terms)}</div>` : ''}`;

    // One line above each animation or activity, saying what to look for.
    const addCue = (targetId, label, text) => {
        const cue = document.createElement('p');
        cue.className = 'text-sm text-slate-300 leading-relaxed';
        cue.innerHTML = `<strong class="text-cyan-300">${label}</strong> ${text}`;
        document.getElementById(targetId).before(cue);
    };
    Object.entries(watch).forEach(([target, text]) => addCue(target, 'Watch for:', text));
    Object.entries(idea).forEach(([target, text]) => addCue(target, 'The idea:', text));

    if (deeper) {
        const box = document.createElement('details');
        box.className = `rounded-xl bg-slate-950 border border-slate-800 ${CODE_LOOK}`;
        box.innerHTML = `
            <summary class="px-4 py-3 text-sm font-semibold text-slate-200 cursor-pointer">Go deeper: ${deeper.title}</summary>
            <div class="px-4 pb-4 space-y-3 text-sm text-slate-300 leading-relaxed">${deeper.text.map(t => `<p>${t}</p>`).join('')}${deeper.list ? `<ul class="list-disc pl-5 space-y-1.5">${deeper.list.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}</div>`;
        host.closest('section').append(box);
    }
}

// =====================================================================
// Summary
// =====================================================================

function renderSummary(host, chapter) {
    const entries = Object.entries(chapter.sections);
    host.className = `p-6 sm:p-8 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-xl space-y-6 ${CODE_LOOK}`;
    host.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
                <h2 class="text-lg sm:text-xl font-bold text-white tracking-tight">${chapter.number ? 'Chapter Summary' : 'Summary'}</h2>
                <p class="text-sm text-slate-400 mt-1">Every definition and key term in one place, for revision.</p>
            </div>
            <button type="button" data-print class="px-4 py-2 rounded-lg text-sm font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white">Print this summary</button>
        </div>
        <div class="space-y-4">
            ${entries.map(([id, s]) => `
                <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-sm leading-relaxed">
                    <h3 class="font-bold text-white">${id} ${s.title}</h3>
                    <p class="text-slate-200">${s.definition}</p>
                    ${s.terms ? termList(s.terms) : ''}
                </div>`).join('')}
        </div>`;
    host.querySelector('[data-print]').onclick = () => printSummary(chapter);
}

/** Prints only the summary, as plain black text on white. */
function printSummary(chapter) {
    const frame = document.createElement('iframe');
    frame.style.cssText = 'position:fixed;width:0;height:0;border:0';
    frame.title = 'Printable summary';
    frame.srcdoc = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${fullTitle(chapter)}</title>
        <style>body{font:11pt/1.45 sans-serif;margin:1.5cm;color:#000}h1{font-size:18pt}h2{font-size:12.5pt;margin:14pt 0 3pt}p,ul{margin:3pt 0}section{break-inside:avoid}</style></head>
        <body><h1>${fullTitle(chapter)}</h1>
        ${Object.entries(chapter.sections).map(([id, s]) => `<section><h2>${id} ${s.title}</h2><p>${s.definition}</p>${s.terms ? `<ul>${s.terms.map(([t, m]) => `<li><b>${t}</b>: ${m}</li>`).join('')}</ul>` : ''}</section>`).join('')}
        </body></html>`;
    frame.onload = () => {
        frame.contentWindow.onafterprint = () => frame.remove();
        frame.contentWindow.focus();
        frame.contentWindow.print();
    };
    document.body.append(frame);
}

// =====================================================================
// Quick check
// =====================================================================

const shuffle = list => {
    const copy = [...list];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
};

class ChapterQuiz {
    /** chapter.quiz: [{ question, options: [[text, feedback], ...] }]. The first option is the right one; the order is shuffled on screen. */
    constructor(host, chapter, onPass) {
        this.host = host;
        this.chapter = chapter;
        this.onPass = onPass;
        const selected = chapter.quizCount
            ? shuffle(chapter.quiz).slice(0, Math.min(chapter.quizCount, chapter.quiz.length))
            : chapter.quiz;
        this.questions = selected.map(q => ({
            question: q.question,
            options: shuffle(q.options.map(([text, feedback], i) => ({ text, feedback, isRight: i === 0 }))),
            chosen: null
        }));
        this.mount();
        showSavedCheckpoint(chapter.slug, BADGE_ID);
    }

    mount() {
        this.host.className = `p-6 sm:p-8 rounded-2xl bg-gradient-to-b from-slate-900 to-slate-950 border border-emerald-500/40 shadow-xl space-y-6 ${CODE_LOOK}`;
        this.host.innerHTML = `
            <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                    <div data-mascot class="w-12 h-12 flex items-center justify-center shrink-0"></div>
                    <div>
                        <h2 class="text-lg font-bold text-white tracking-tight">Quick Check</h2>
                        <p class="text-sm text-slate-400">Get all ${this.questions.length} right to pass${this.chapter.number ? ' this chapter' : ''}. You can change your answers.</p>
                    </div>
                </div>
                <span id="${BADGE_ID}" class="${SCORE_LOOK}">Score: 0 / ${this.questions.length}</span>
            </div>
            ${this.questions.map((q, n) => `
                <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3" role="group" aria-label="Question ${n + 1}">
                    <p class="text-sm sm:text-base text-slate-100"><strong>${n + 1}.</strong> ${q.question}</p>
                    <div class="space-y-2">
                        ${q.options.map((option, i) => `<button type="button" data-q="${n}" data-o="${i}" class="w-full p-3 rounded-lg text-left text-sm border transition-colors disabled:cursor-default"><span class="font-semibold mr-2">${String.fromCharCode(65 + i)}.</span>${option.text}</button>`).join('')}
                    </div>
                    <p data-feedback="${n}" class="text-sm leading-relaxed" aria-live="polite"></p>
                </div>`).join('')}
            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-200" data-reaction aria-live="polite">Pick an answer for each question above.</div>`;
        this.host.querySelectorAll('[data-q]').forEach(btn => {
            btn.onclick = () => this.choose(Number(btn.dataset.q), Number(btn.dataset.o));
        });
        this.setMood('briefing');
        this.questions.forEach((_, n) => this.drawQuestion(n));
    }

    setMood(mood) {
        this.host.querySelector('[data-mascot]').innerHTML = renderCompanionSvg({ mood, width: 44, height: 48 });
    }

    drawQuestion(n) {
        const q = this.questions[n];
        const isSolved = q.chosen !== null && q.options[q.chosen].isRight;
        this.host.querySelectorAll(`[data-q="${n}"]`).forEach((btn, i) => {
            const isChosen = q.chosen === i;
            btn.setAttribute('aria-pressed', String(isChosen));
            btn.disabled = isSolved;
            const look = isChosen && isSolved ? 'bg-emerald-950/60 border-emerald-500 text-emerald-100'
                : isChosen ? 'bg-rose-950/60 border-rose-500 text-rose-100'
                : isSolved ? 'bg-slate-950 border-slate-800 text-slate-500'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200';
            btn.className = `w-full p-3 rounded-lg text-left text-sm border transition-colors disabled:cursor-default ${look}`;
        });
        const feedback = this.host.querySelector(`[data-feedback="${n}"]`);
        feedback.className = `text-sm leading-relaxed ${isSolved ? 'text-emerald-300' : 'text-rose-300'}`;
        feedback.innerHTML = q.chosen === null ? '' : `<strong>${isSolved ? 'Correct.' : 'Not quite.'}</strong> ${q.options[q.chosen].feedback}`;
    }

    choose(n, optionIndex) {
        const q = this.questions[n];
        q.chosen = optionIndex;
        this.drawQuestion(n);

        const total = this.questions.length;
        const score = this.questions.filter(item => item.chosen !== null && item.options[item.chosen].isRight).length;
        const isPassed = score === total;
        const badge = document.getElementById(BADGE_ID);
        badge.textContent = `Score: ${score} / ${total}`;
        badge.className = isPassed ? PASSED_LOOK : SCORE_LOOK;

        const reaction = this.host.querySelector('[data-reaction]');
        if (isPassed) {
            this.setMood('solved');
            markChapterPassed(this.chapter.slug);
            reaction.textContent = this.chapter.passMessage;
            this.onPass();
        } else {
            this.setMood(q.options[optionIndex].isRight ? 'briefing' : 'blocked');
            reaction.textContent = q.options[optionIndex].isRight ? `Nice. ${score} of ${total} so far.` : 'Have another look at that section, then try a different answer.';
        }
    }
}
