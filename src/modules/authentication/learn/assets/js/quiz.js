// Quick-check quiz: questions and options are shuffled on every load, each option
// has its own feedback, and nothing marks the right answer in the page until the
// learner picks it. A wrong pick can be retried; only the first pick is scored.
import {
  getAuthChapterSlugFromPath,
  isAuthChapterDone,
  markAuthChapterDone,
  getNextAuthChapter
} from './auth-crash-progress.js?v=20261204b';

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function mountQuiz(container, pool, { pick = pool.length } = {}) {
  const slug = getAuthChapterSlugFromPath();
  const questions = shuffle(pool).slice(0, pick);
  let answered = 0;
  let solvedCount = 0;
  let firstTryRight = 0;

  if (slug && isAuthChapterDone(slug)) {
    const saved = document.createElement('div');
    saved.className = 'quiz-saved-badge';
    saved.textContent = '✓ Chapter completed — feel free to practice again with a fresh pair.';
    container.appendChild(saved);
  }

  const scoreEl = document.createElement('p');
  scoreEl.className = 'quiz-score';
  scoreEl.setAttribute('aria-live', 'polite');
  scoreEl.textContent = `0 of ${questions.length} answered`;

  const completeBanner = document.createElement('div');
  completeBanner.className = 'quiz-done-banner';
  completeBanner.hidden = true;

  questions.forEach((q, qi) => {
    const card = document.createElement('div');
    card.className = 'quiz-q';
    card.innerHTML = `<h3>${qi + 1}. ${q.prompt}</h3>${q.code ? `<pre><code>${q.code}</code></pre>` : ''}<div class="quiz-options" role="group" aria-label="Answer options"></div><div class="quiz-feedback" aria-live="polite"></div>`;
    const opts = card.querySelector('.quiz-options');
    const fb = card.querySelector('.quiz-feedback');
    let attempted = false;
    let solved = false;

    const buttons = shuffle(q.options).map((opt) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.innerHTML = opt.text;
      b.addEventListener('click', () => {
        if (solved) return;
        b.classList.add(opt.correct ? 'picked-good' : 'picked-bad');
        fb.innerHTML = `<span class="${opt.correct ? 'good' : 'bad'}">${opt.correct ? '✔ Right.' : '✘ Not quite.'}</span> ${opt.feedback}${opt.correct ? '' : ' Try another option.'}`;
        if (!attempted) {
          attempted = true;
          answered++;
          if (opt.correct) firstTryRight++;
        }
        if (opt.correct) {
          solved = true;
          solvedCount++;
          buttons.forEach((x) => { if (x !== b) x.disabled = true; });
          if (slug && solvedCount === questions.length) {
            markAuthChapterDone(slug);
            const next = getNextAuthChapter(slug);
            completeBanner.hidden = false;
            completeBanner.innerHTML = next
              ? `<strong>✓ Chapter complete!</strong> Progress saved. <a href="${next.page}">Continue to Chapter ${next.number}: ${next.title} →</a>`
              : `<strong>✓ All 6 Authentication Crash Course Chapters Complete!</strong> <a href="../../../../module.html?module=authentication&lab=1">Open 14 Authentication Labs →</a> · <a href="../../../../index.html">PSA Catalog</a>`;
          }
        } else {
          b.disabled = true;
        }
        scoreEl.textContent = `${answered} of ${questions.length} answered · ${firstTryRight} right on the first try`;
      });
      opts.appendChild(b);
      return b;
    });
    container.appendChild(card);
  });
  container.appendChild(scoreEl);
  container.appendChild(completeBanner);
}
