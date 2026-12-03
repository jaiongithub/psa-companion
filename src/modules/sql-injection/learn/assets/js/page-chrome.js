// Shared page behaviour: reading-progress bar and table-of-contents highlighting.
export function initPageChrome() {
  const bar = document.querySelector('#progress');
  if (bar) {
    window.addEventListener('scroll', () => {
      const h = document.documentElement;
      bar.style.width = `${(h.scrollTop / (h.scrollHeight - h.clientHeight)) * 100}%`;
    }, { passive: true });
  }
  const links = [...document.querySelectorAll('.toc a')];
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === `#${en.target.id}`));
    });
  }, { rootMargin: '-30% 0px -60% 0px' });
  document.querySelectorAll('section.lesson').forEach((s) => observer.observe(s));
}

export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait = (ms) => new Promise((r) => setTimeout(r, reduceMotion() ? 0 : ms));
