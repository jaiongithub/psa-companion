// Step-by-step scene player.
// The root element gets classes s1..sN for every step reached, so CSS can describe
// each step declaratively and "Back" simply removes classes.
// Each step may also run an onEnter(root, stepIndex) hook for JS-driven changes.

const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function createScene({ root, captionEl, controlsEl, steps, interval = 3200, onStep }) {
  let step = 0;
  let timer = null;

  controlsEl.innerHTML = `
    <button type="button" class="primary" data-act="play">▶ Play</button>
    <button type="button" data-act="back" aria-label="Previous step">‹ Back</button>
    <button type="button" data-act="next" aria-label="Next step">Next ›</button>
    <button type="button" data-act="restart">↺ Restart</button>
    <div class="scene-dots" aria-hidden="true">${steps.map(() => '<span></span>').join('')}</div>
    <span class="step-count" aria-live="polite"></span>`;
  const playBtn = controlsEl.querySelector('[data-act="play"]');
  const backBtn = controlsEl.querySelector('[data-act="back"]');
  const nextBtn = controlsEl.querySelector('[data-act="next"]');
  const dots = [...controlsEl.querySelectorAll('.scene-dots span')];
  const counter = controlsEl.querySelector('.step-count');
  captionEl.setAttribute('aria-live', 'polite');

  function render() {
    for (let i = 1; i < steps.length; i++) root.classList.toggle(`s${i}`, i <= step);
    captionEl.innerHTML = steps[step].caption;
    counter.textContent = `Step ${step + 1} of ${steps.length}`;
    dots.forEach((d, i) => d.classList.toggle('on', i <= step));
    backBtn.disabled = step === 0;
    nextBtn.disabled = step === steps.length - 1;
    if (!timer) playBtn.textContent = step === steps.length - 1 ? '▶ Replay' : '▶ Play';
    if (steps[step].onEnter) steps[step].onEnter(root, step);
    if (onStep) onStep(step);
  }

  function stop() {
    clearInterval(timer); timer = null;
    playBtn.textContent = step === steps.length - 1 ? '▶ Replay' : '▶ Play';
  }

  function play() {
    if (timer) { stop(); return; }
    if (step === steps.length - 1) { step = 0; render(); }
    playBtn.textContent = '❚❚ Pause';
    timer = setInterval(() => {
      if (step >= steps.length - 1) { stop(); return; }
      step++; render();
      if (step >= steps.length - 1) stop();
    }, reduceMotion() ? interval * 1.5 : interval);
  }

  controlsEl.addEventListener('click', (e) => {
    const act = e.target.closest('button')?.dataset.act;
    if (!act) return;
    if (act === 'play') return play();
    stop();
    if (act === 'back' && step > 0) step--;
    if (act === 'next' && step < steps.length - 1) step++;
    if (act === 'restart') step = 0;
    render();
  });

  render();
  return { go(n) { stop(); step = n; render(); }, get step() { return step; } };
}
