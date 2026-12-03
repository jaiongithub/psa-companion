/**
 * Scene Player
 * Plays a story-style SVG animation with captions, play/pause and step controls.
 * A scene's update() only depends on the current time, so learners can jump anywhere.
 * 100% client-side, zero external dependencies.
 */

const clamp01 = n => Math.min(1, Math.max(0, n));
const easeInOut = n => (n < 0.5 ? 2 * n * n : 1 - Math.pow(-2 * n + 2, 2) / 2);
export const lerp = (a, b, p) => a + (b - a) * p;

const NARROW_CONTAINER_PX = 560;
const CAMERA_MOVE_SECONDS = 0.9;
const PHONE_GLIDE_SECONDS = 0.4; // follow positions after the first must be later than this

export class ScenePlayer {
    /**
     * @param {HTMLElement} host
     * @param {object} scene
     *   label         - accessible description of the animation
     *   width, height - scene size in SVG units
     *   narrowWidth   - how much of the scene a phone shows at once
     *   steps         - [{ title, text, seconds, camera: [cx, cy, width], follow: [[second, cx], ...] }]
     *                   camera frames wide screens; follow pans phones along the action
     *   art           - SVG markup; elements that move carry a data-k key
     *   update        - (clip) => void, positions every moving element for the current time
     */
    constructor(host, scene) {
        this.host = host;
        this.scene = { narrowWidth: 420, ...scene };
        this.time = 0;
        this.isPlaying = false;
        this.hasStarted = false;
        this.pausedByScroll = false;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let start = 0;
        this.steps = scene.steps.map(step => {
            const timed = { ...step, start, end: start + step.seconds };
            start = timed.end;
            return timed;
        });
        this.duration = start;
        this.buildCameraTracks();
        this.mount();
        this.clip = this.createClip();
        this.render();
        this.watchVisibility();
    }

    destroy() {
        this.isPlaying = false;
        cancelAnimationFrame(this.frame);
        if (this.ro) this.ro.disconnect();
        if (this.io) this.io.disconnect();
    }

    // ---------- Camera ----------
    buildCameraTracks() {
        const { width, height } = this.scene;
        this.wideTrack = [];
        this.narrowTrack = [];
        this.steps.forEach((step, i) => {
            const view = step.camera || [width / 2, height / 2, width];
            this.wideTrack.push({ t: i === 0 ? 0 : step.start + CAMERA_MOVE_SECONDS, v: view }, { t: step.end, v: view });
            // Phones: glide to the step's first position, then hold the last one until the step ends.
            const follow = step.follow || [];
            follow.forEach(([second, cx], n) => {
                const glide = i > 0 && n === 0 ? PHONE_GLIDE_SECONDS : 0;
                this.narrowTrack.push({ t: step.start + second + glide, v: [cx] });
            });
            if (follow.length > 0) this.narrowTrack.push({ t: step.end, v: [follow[follow.length - 1][1]] });
        });
        if (this.narrowTrack.length === 0) this.narrowTrack.push({ t: 0, v: [width / 2] });
    }

    sampleTrack(track) {
        const next = track.findIndex(key => key.t >= this.time);
        if (next === 0) return track[0].v;
        if (next === -1) return track[track.length - 1].v;
        const a = track[next - 1];
        const b = track[next];
        const p = easeInOut(clamp01((this.time - a.t) / (b.t - a.t || 1)));
        return a.v.map((n, i) => lerp(n, b.v[i], p));
    }

    updateCamera() {
        const { width, height, narrowWidth } = this.scene;
        const isNarrow = this.svg.parentElement.clientWidth < NARROW_CONTAINER_PX;
        let x, y, w, h;
        if (isNarrow) {
            const [cx] = this.sampleTrack(this.narrowTrack);
            w = narrowWidth;
            h = height;
            // Phones never pan past the edge of the scene.
            x = Math.min(Math.max(cx - w / 2, 0), width - w);
            y = 0;
        } else {
            const [cx, cy, viewWidth] = this.sampleTrack(this.wideTrack);
            w = viewWidth;
            h = w * (height / width);
            [x, y] = [cx - w / 2, cy - h / 2];
        }
        this.svg.setAttribute('viewBox', `${x} ${y} ${w} ${h}`);
    }

    // ---------- Markup ----------
    mount() {
        const button = (key, label, text, look = 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200') =>
            `<button type="button" data-ctl="${key}" aria-label="${label}" class="px-3 py-2 rounded-lg text-sm font-semibold border transition-colors whitespace-nowrap ${look}">${text}</button>`;

        this.host.innerHTML = `
            <div class="rounded-2xl overflow-hidden border border-slate-800 bg-[#0b1226]">
                <div><svg class="block w-full h-auto select-none" role="img" aria-label="${this.scene.label}" xmlns="http://www.w3.org/2000/svg" font-family="Inter, sans-serif">${this.scene.art}</svg></div>
                <div class="p-4 sm:p-5 space-y-3 bg-slate-950 border-t border-slate-800">
                    <div class="min-h-[8.5rem] sm:min-h-[5rem]">
                        <div data-ctl="title" class="text-base font-bold text-white"></div>
                        <p data-ctl="text" class="text-sm text-slate-300 leading-relaxed mt-1"></p>
                    </div>
                    <div class="flex gap-1.5">
                        ${this.steps.map((step, i) => `<button type="button" data-step="${i}" aria-label="Go to step ${i + 1}: ${step.title}" title="${step.title}" class="flex-1 py-2"><span class="block h-1.5 rounded-full bg-slate-800 overflow-hidden"><span class="block h-full bg-emerald-400" data-fill style="width:0%"></span></span></button>`).join('')}
                    </div>
                    <div class="flex flex-wrap items-center justify-between gap-3">
                        <span data-ctl="count" class="text-xs text-slate-400"></span>
                        <div class="flex items-center gap-2">
                            ${button('prev', 'Previous step', '‹ Back')}
                            ${button('play', 'Play', '▶ Play', 'min-w-[8rem] bg-emerald-500 hover:bg-emerald-400 border-emerald-400 text-slate-950')}
                            ${button('next', 'Next step', 'Next ›')}
                        </div>
                    </div>
                </div>
            </div>`;

        this.svg = this.host.querySelector('svg');
        this.ui = {};
        this.host.querySelectorAll('[data-ctl]').forEach(el => { this.ui[el.dataset.ctl] = el; });
        this.fills = [...this.host.querySelectorAll('[data-fill]')];
        this.parts = {};
        this.svg.querySelectorAll('[data-k]').forEach(el => { this.parts[el.dataset.k] = el; });

        this.ui.play.onclick = () => this.togglePlay();
        this.ui.prev.onclick = () => this.goToStep(this.stepIndex() - 1);
        this.ui.next.onclick = () => this.goToStep(this.stepIndex() + 1);
        this.host.querySelectorAll('[data-step]').forEach(el => {
            el.onclick = () => this.goToStep(Number(el.dataset.step));
        });
        this.ro = new ResizeObserver(() => this.updateCamera());
        this.ro.observe(this.svg.parentElement);
    }

    // ---------- Helpers handed to scene.update() ----------
    createClip() {
        const part = k => {
            if (!this.parts[k]) throw new Error(`Scene part not found: ${k}`);
            return this.parts[k];
        };
        const clip = {
            time: () => this.time,
            /** Eased progress 0..1 between two moments (in seconds) of a step. */
            p: (step, from, to) => easeInOut(clip.linear(step, from, to)),
            linear: (step, from, to) => clamp01((this.time - this.steps[step].start - from) / (to - from)),
            show: (k, opacity) => { part(k).setAttribute('opacity', clamp01(opacity)); },
            place: (k, x, y, scale = 1, rotate = 0) => {
                part(k).setAttribute('transform', `translate(${x} ${y}) rotate(${rotate}) scale(${scale})`);
            },
            attr: (k, name, value) => part(k).setAttribute(name, value),
            text: (k, value) => { if (part(k).textContent !== value) part(k).textContent = value; },
            /** Show part of a string, as if it were being typed. */
            type: (k, value, progress) => clip.text(k, value.slice(0, Math.round(value.length * progress))),
            /** Move a part between points, visible only during the trip. */
            fly: (k, step, from, to, points) => {
                const raw = clip.linear(step, from, to);
                const legs = points.length - 1;
                const along = easeInOut(raw) * legs;
                const leg = Math.min(Math.floor(along), legs - 1);
                const q = along - leg;
                clip.place(k, lerp(points[leg][0], points[leg + 1][0], q), lerp(points[leg][1], points[leg + 1][1], q));
                clip.show(k, Math.min(raw, 1 - raw) * 12);
            }
        };
        return clip;
    }

    // ---------- Playback ----------
    stepIndex() {
        const i = this.steps.findIndex(step => this.time < step.end);
        return i === -1 ? this.steps.length - 1 : i;
    }

    goToStep(index) {
        const i = Math.min(Math.max(index, 0), this.steps.length - 1);
        this.hasStarted = true;
        if (this.reducedMotion) {
            // Without motion, show the finished picture of the step instead of its first frame.
            this.time = this.steps[i].end - 0.01;
            this.render();
        } else {
            this.time = this.steps[i].start;
            this.play();
        }
    }

    togglePlay() {
        if (this.isPlaying) {
            this.pause();
            return;
        }
        if (this.time >= this.duration) this.time = 0;
        this.play();
    }

    play() {
        this.hasStarted = true;
        this.pausedByScroll = false;
        if (!this.isPlaying) {
            this.isPlaying = true;
            this.lastFrame = null;
            this.frame = requestAnimationFrame(now => this.tick(now));
        }
        this.render();
    }

    pause() {
        this.isPlaying = false;
        cancelAnimationFrame(this.frame);
        this.render();
    }

    tick(now) {
        // Cap the jump so returning from a background tab does not skip ahead.
        if (this.lastFrame !== null) this.time = Math.min(this.duration, this.time + Math.min(now - this.lastFrame, 100) / 1000);
        this.lastFrame = now;
        if (this.time >= this.duration) {
            if (this.scene.loop && !this.reducedMotion) this.time = 0;
            else this.isPlaying = false;
        }
        this.render();
        if (this.isPlaying) this.frame = requestAnimationFrame(next => this.tick(next));
    }

    render() {
        this.scene.update(this.clip);
        this.updateCamera();
        const i = this.stepIndex();
        const step = this.steps[i];
        if (this.shownStep !== i) {
            this.shownStep = i;
            this.ui.title.textContent = step.title;
            this.ui.text.textContent = step.text;
            this.ui.count.textContent = `Step ${i + 1} of ${this.steps.length}`;
        }
        this.fills.forEach((fill, n) => {
            fill.style.width = `${clamp01((this.time - this.steps[n].start) / this.steps[n].seconds) * 100}%`;
        });
        const isDone = this.time >= this.duration;
        const label = this.isPlaying ? '⏸ Pause' : isDone ? '↻ Watch again' : '▶ Play';
        if (this.ui.play.textContent !== label) {
            this.ui.play.textContent = label;
            this.ui.play.setAttribute('aria-label', label.slice(2));
        }
        this.ui.prev.disabled = i === 0;
        this.ui.next.disabled = i === this.steps.length - 1;
        [this.ui.prev, this.ui.next].forEach(b => { b.style.opacity = b.disabled ? 0.35 : 1; });
    }

    /** Start the first time the scene is on screen, and hold it while it is out of view. */
    watchVisibility() {
        this.io = new IntersectionObserver(entries => {
            const entry = entries[entries.length - 1];
            if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
                if (!this.reducedMotion && (!this.hasStarted || this.pausedByScroll)) this.play();
            } else if (!entry.isIntersecting && this.isPlaying) {
                this.pause();
                this.pausedByScroll = true;
            }
        }, { threshold: [0, 0.6] });
        this.io.observe(this.svg);
    }
}

// =====================================================================
// Drawing kit: shared illustrations for scenes
// =====================================================================

export const art = {
    /** Laptop with a light screen. Content is drawn in screen coordinates. */
    laptop: (x, y, w, h, content) => `
        <g transform="translate(${x} ${y})">
            <rect width="${w}" height="${h}" rx="10" fill="#1e293b" stroke="#475569" stroke-width="2"/>
            <path d="M -18 ${h + 10} Q -18 ${h} -8 ${h} H ${w + 8} Q ${w + 18} ${h} ${w + 18} ${h + 10} Q ${w + 18} ${h + 14} ${w + 12} ${h + 14} H -12 Q -18 ${h + 14} -18 ${h + 10} Z" fill="#334155"/>
            <rect x="${w / 2 - 22}" y="${h}" width="44" height="5" rx="2.5" fill="#1e293b"/>
            <svg x="8" y="8" width="${w - 16}" height="${h - 16}" viewBox="0 0 ${w - 16} ${h - 16}">
                <rect width="${w - 16}" height="${h - 16}" rx="4" fill="#f8fafc"/>
                ${content}
            </svg>
        </g>`,

    person: (x, y, color, name) => `
        <g transform="translate(${x} ${y})">
            <circle cy="-16" r="15" fill="#f1c9a5"/>
            <path d="M -15 -18 A 15 15 0 0 1 15 -18 Q 6 -26 -15 -18 Z" fill="#3f2a1d"/>
            <path d="M -26 30 Q -26 4 0 4 Q 26 4 26 30 Z" fill="${color}"/>
            <text y="48" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">${name}</text>
        </g>`,

    hoodedPerson: (x, y, hood, face, eyes, body, name) => `
        <g transform="translate(${x} ${y})">
            <path d="M -24 -6 Q -24 -40 0 -40 Q 24 -40 24 -6 Z" fill="${hood}"/>
            <circle cy="-16" r="14" fill="${face}"/>
            <circle cx="-5" cy="-18" r="2.5" fill="${eyes}"/><circle cx="5" cy="-18" r="2.5" fill="${eyes}"/>
            <path d="M -26 30 Q -26 -2 0 -2 Q 26 -2 26 30 Z" fill="${body}"/>
            <text y="48" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">${name}</text>
        </g>`,

    rack: (x, y, w, units, label) => {
        const unitHeight = 34;
        const h = units * unitHeight + 14;
        const rows = Array.from({ length: units }, (_, i) => `
            <g transform="translate(8 ${10 + i * unitHeight})">
                <rect width="${w - 16}" height="${unitHeight - 6}" rx="4" fill="#0f172a" stroke="#475569"/>
                <circle cx="13" cy="14" r="3.5" fill="#34d399"/>
                <circle cx="25" cy="14" r="3.5" fill="${i % 2 ? '#38bdf8' : '#fbbf24'}"/>
                <path d="M 42 9 H ${w - 28} M 42 14 H ${w - 28} M 42 19 H ${w - 28}" stroke="#334155" stroke-width="2"/>
            </g>`).join('');
        return `
            <g transform="translate(${x} ${y})">
                <rect width="${w}" height="${h}" rx="8" fill="#1e293b" stroke="#64748b" stroke-width="2"/>
                ${rows}
                <text x="${w / 2}" y="${h + 22}" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">${label}</text>
            </g>`;
    },

    database: (x, y, w, h, label) => `
        <g transform="translate(${x} ${y})">
            <path d="M 0 14 V ${h - 14} A ${w / 2} 14 0 0 0 ${w} ${h - 14} V 14" fill="#1e3a5f" stroke="#60a5fa" stroke-width="2"/>
            <ellipse cx="${w / 2}" cy="14" rx="${w / 2}" ry="14" fill="#2b5486" stroke="#60a5fa" stroke-width="2"/>
            <path d="M 0 ${h * 0.42} A ${w / 2} 14 0 0 0 ${w} ${h * 0.42} M 0 ${h * 0.68} A ${w / 2} 14 0 0 0 ${w} ${h * 0.68}" fill="none" stroke="#60a5fa" stroke-width="1.5" opacity="0.6"/>
            <text x="${w / 2}" y="${h + 24}" text-anchor="middle" font-size="14" font-weight="600" fill="#e2e8f0">${label}</text>
        </g>`,

    /** A small message card, centred on its own origin so it can be moved around. */
    message: (k, label, w, fill, color = '#ffffff') => `
        <g data-k="${k}" opacity="0">
            <rect x="${-w / 2}" y="-17" width="${w}" height="34" rx="9" fill="${fill}" stroke="#ffffff" stroke-opacity="0.5"/>
            <text y="5" text-anchor="middle" font-size="14" font-weight="600" fill="${color}">${label}</text>
        </g>`,

    /** Web page thumbnail, centred on its own origin. */
    page: (k, accent) => `
        <g data-k="${k}" opacity="0">
            <rect x="-24" y="-30" width="48" height="60" rx="4" fill="#f8fafc" stroke="#94a3b8"/>
            <rect x="-24" y="-30" width="48" height="13" rx="4" fill="${accent}"/>
            <path d="M -16 -6 H 16 M -16 3 H 16 M -16 12 H 4" stroke="#94a3b8" stroke-width="3"/>
        </g>`,

    padlock: k => `
        <g data-k="${k}" opacity="0">
            <path d="M -4 -1 V -5 A 4 4 0 0 1 4 -5 V -1" fill="none" stroke="#16a34a" stroke-width="2"/>
            <rect x="-6" y="-1" width="12" height="9" rx="2" fill="#16a34a"/>
        </g>`
};
