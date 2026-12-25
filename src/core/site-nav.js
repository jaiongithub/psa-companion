/**
 * Site Navigator
 * A "Go to" menu for the page header. It jumps straight to any module, or to any chapter inside one.
 * Usage: put <div data-site-nav></div> in the header and load this file as a module.
 * In a crowded header, data-site-nav="compact" shows only the icon on phones.
 * The list of modules and chapters lives in site-map.js.
 */
import { SITE_MAP } from './site-map.js?v=20261225b';

const ROOT = new URL('../../', import.meta.url);
const hrefOf = page => new URL(page, ROOT).href;

const STYLE = `
    .site-nav { font-family: Inter, sans-serif; }
    .site-nav * { box-sizing: border-box; }
    .site-nav-toggle { display: flex; align-items: center; gap: 0.4rem; padding: 0.4rem 0.75rem; border-radius: 0.5rem; border: 1px solid #0891b2; background: #083344; color: #cffafe; font: 600 0.8125rem/1.25rem Inter, sans-serif; white-space: nowrap; cursor: pointer; }
    .site-nav-toggle:hover, .site-nav-toggle[aria-expanded="true"] { background: #155e75; }
    .site-nav :is(button, a):focus-visible { outline: 2px solid #22d3ee; outline-offset: 2px; }
    .site-nav-panel { position: fixed; right: max(1rem, calc((100vw - 80rem) / 2 + 1.5rem)); width: min(46rem, calc(100vw - 2rem)); overflow: hidden; display: grid; grid-template-columns: 15rem minmax(0, 1fr); border-radius: 1rem; border: 1px solid #334155; background: #0b1226; box-shadow: 0 25px 50px rgba(0, 0, 0, 0.6); color: #e2e8f0; text-align: left; z-index: 60; }
    .site-nav-panel[hidden] { display: none; }
    .site-nav-modules { padding: 0.75rem; background: #020617; border-right: 1px solid #1e293b; display: flex; flex-direction: column; gap: 0.25rem; overflow-y: auto; }
    .site-nav-pages { padding: 0.75rem; overflow-y: auto; }
    .site-nav-module, .site-nav-link { display: flex; align-items: baseline; gap: 0.6rem; width: 100%; padding: 0.5rem 0.75rem; border-radius: 0.5rem; border: 1px solid transparent; background: transparent; color: #e2e8f0; font: 500 0.875rem/1.25rem Inter, sans-serif; text-align: left; text-decoration: none; cursor: pointer; }
    .site-nav-module:hover, .site-nav-link:hover { background: #1e293b; color: #ffffff; }
    .site-nav-module[aria-pressed="true"] { background: #164e63; border-color: #0891b2; color: #ffffff; font-weight: 600; }
    .site-nav-link[aria-current="page"] { background: #064e3b; border-color: #059669; color: #ffffff; }
    .site-nav-number { flex: none; min-width: 1.25rem; color: #67e8f9; font-weight: 600; }
    .site-nav-title { padding: 0.25rem 0.75rem 0.5rem; font: 700 0.9375rem/1.25rem Inter, sans-serif; color: #ffffff; }
    .site-nav-labs { margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid #1e293b; }
    @media (max-width: 639px) {
        [data-site-nav="compact"] .site-nav-label { display: none; }
        .site-nav-panel { right: 0.5rem; width: calc(100vw - 1rem); display: block; overflow-y: auto; }
        .site-nav-panel[hidden] { display: none; }
        .site-nav-modules { flex-direction: row; flex-wrap: wrap; border-right: 0; border-bottom: 1px solid #1e293b; }
        .site-nav-module { width: auto; border-color: #334155; }
    }`;

const entriesOf = module => [module.overview, ...module.chapters, module.labs].filter(Boolean);

/** The page now open, as { module, entry }. */
function findCurrent() {
    const here = new URL(location.href);
    // The lab page is shared, so its address says which module is open.
    if (here.pathname.endsWith('/module.html')) {
        const slug = here.searchParams.get('module') || 'path-traversal';
        const module = SITE_MAP.find(m => m.slug === slug);
        return { module, entry: module?.labs };
    }
    for (const module of SITE_MAP) {
        const entry = entriesOf(module).find(item => new URL(hrefOf(item.page)).pathname === here.pathname);
        if (entry) return { module, entry };
    }
    return {};
}

class SiteNav {
    constructor(host) {
        this.host = host;
        this.current = findCurrent();
        host.classList.add('site-nav');
        host.innerHTML = `
            <button type="button" class="site-nav-toggle" aria-expanded="false" aria-controls="site-nav-panel" aria-label="Go to"><span aria-hidden="true">☰</span><span class="site-nav-label">Go to ▾</span></button>
            <nav id="site-nav-panel" class="site-nav-panel" aria-label="All modules and chapters" hidden>
                <div class="site-nav-modules">
                    <a class="site-nav-link" href="${hrefOf('index.html')}">Home</a>
                    ${SITE_MAP.map(m => `<button type="button" class="site-nav-module" data-module="${m.slug}">${m.name}</button>`).join('')}
                </div>
                <div class="site-nav-pages"></div>
            </nav>`;
        this.toggle = host.querySelector('.site-nav-toggle');
        this.panel = host.querySelector('.site-nav-panel');
        this.pages = host.querySelector('.site-nav-pages');

        // The header blurs what is behind it, which would trap a fixed panel inside it.
        document.body.append(this.panel);
        this.panel.classList.add('site-nav');

        this.toggle.onclick = () => (this.panel.hidden ? this.open() : this.close());
        this.panel.querySelectorAll('[data-module]').forEach(btn => { btn.onclick = () => this.show(btn.dataset.module); });
        document.addEventListener('keydown', event => {
            if (event.key !== 'Escape' || this.panel.hidden) return;
            this.close();
            this.toggle.focus();
        });
        document.addEventListener('pointerdown', event => {
            if (!this.panel.contains(event.target) && !this.toggle.contains(event.target)) this.close();
        });
        // The panel sits at the end of the page, so hand the Tab key back and forth.
        this.toggle.addEventListener('keydown', event => {
            if (event.key !== 'Tab' || event.shiftKey || this.panel.hidden) return;
            event.preventDefault();
            this.panel.querySelector('a, button').focus();
        });
        this.panel.addEventListener('keydown', event => {
            if (event.key !== 'Tab') return;
            const stops = [...this.panel.querySelectorAll('a, button')];
            const isLeaving = document.activeElement === (event.shiftKey ? stops[0] : stops[stops.length - 1]);
            if (!isLeaving) return;
            event.preventDefault();
            this.toggle.focus();
        });
        addEventListener('resize', () => { if (!this.panel.hidden) this.place(); });
        this.show((this.current.module || SITE_MAP[0]).slug);
    }

    open() {
        this.show((this.current.module || SITE_MAP[0]).slug);
        this.panel.hidden = false;
        this.toggle.setAttribute('aria-expanded', 'true');
        this.place();
    }

    close() {
        this.panel.hidden = true;
        this.toggle.setAttribute('aria-expanded', 'false');
    }

    place() {
        const top = this.toggle.getBoundingClientRect().bottom + 10;
        this.panel.style.top = `${top}px`;
        this.panel.style.maxHeight = `${innerHeight - top - 12}px`;
    }

    show(slug) {
        const module = SITE_MAP.find(m => m.slug === slug);
        this.panel.querySelectorAll('[data-module]').forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.module === slug)));
        const link = item => `<a class="site-nav-link" href="${hrefOf(item.page)}"${item === this.current.entry ? ' aria-current="page"' : ''}><span class="site-nav-number">${item.number ?? ''}</span><span>${item.title}</span></a>`;
        this.pages.innerHTML = `
            <div class="site-nav-title">${module.name}</div>
            ${module.overview ? link(module.overview) : ''}
            ${module.chapters.map(link).join('')}
            ${module.labs ? `<div class="site-nav-labs">${link(module.labs)}</div>` : ''}`;
        // Links to a section of the page already open do not reload it, so close the menu here.
        this.pages.querySelectorAll('a').forEach(a => { a.addEventListener('click', () => this.close()); });
    }
}

const style = document.createElement('style');
style.textContent = STYLE;
document.head.append(style);
document.querySelectorAll('[data-site-nav]').forEach(host => new SiteNav(host));
