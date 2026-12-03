/**
 * UIRenderer
 * Master UI coordinator connecting engines, motion graphics, and state management.
 */
import { escapeHtml } from './quiz-engine.js?v=20261201a';
import { resolveStatusCode } from './pipeline-tracer.js?v=20261204c';
import { DEFAULT_VFS_TREE_NODES, VFS_DIRECTORIES, isServedFile } from '../engines/posix-vfs-engine.js?v=20261201a';
import { ConfinementBoundaryMotionGraphic } from '../../assets/motion-graphics/confinement-boundary.js?v=20261201a';
import { CommandInjectionMotionGraphic } from '../../assets/motion-graphics/command-injection-boundary.js?v=20261201a';
import { renderCompanionSvg, launchCelebrationConfetti, stopCelebrationConfetti } from '../../assets/motion-graphics/cyber-companion.js?v=20261201a';
import { ScenePlayer } from '../../assets/motion-graphics/scene-player.js?v=20261201b';

export class UIRenderer {
    constructor({ moduleConfig, arenaConfig, stateManager, pipelineTracer, quizEngine, router }) {
        this.moduleConfig = moduleConfig;
        this.arenaConfig = arenaConfig;
        this.stateManager = stateManager;
        this.pipelineTracer = pipelineTracer;
        this.quizEngine = quizEngine;
        this.router = router;

        this.motionGraphic = null;
        this.activeScenePlayer = null;
        this.hintStep = 0;
        this.activeLabIndex = 0;
        this.activeArenaIndex = 0;
        this.currentView = 'lab'; // 'lab' | 'playground'
        this.isReady = false; // true once the first view has rendered
    }

    init(initialLabIndex = 0, initialView = 'lab') {
        this.activeLabIndex = initialLabIndex;
        this.currentView = initialView;
        this.stateManager.load(this.moduleConfig.labs);

        // Mount modular motion graphic component
        const motionType = this.moduleConfig.moduleMetadata.motionGraphicType ||
            (this.moduleConfig.moduleMetadata.slug === 'command-injection' ? 'command-injection-boundary' : 'confinement-boundary');

        if (motionType === 'command-injection-boundary') {
            this.motionGraphic = new CommandInjectionMotionGraphic('normal-motion-graphic-host');
        } else {
            this.motionGraphic = new ConfinementBoundaryMotionGraphic('normal-motion-graphic-host', {
                trustedRoot: '/var/www/images/',
                targetFile: '/etc/passwd',
                normalFile: '218.png'
            });
        }
        this.motionGraphic.render();

        // Render persistent module headers
        this.renderModuleHeader();
        this.renderCommonMission();
        this.renderFundamentals();
        this.renderPipelineLabels();

        if (this.currentView === 'playground') {
            this.showPlaygroundView();
        } else {
            this.selectLab(this.activeLabIndex, false);
        }

        // Setup global event listeners
        this.bindEvents();
        this.isReady = true;
    }

    /** Start each newly opened view at the top. Skipped on page load so a refresh keeps its place. */
    scrollToViewTop() {
        if (this.isReady) window.scrollTo({ top: 0, behavior: 'instant' });
    }

    bindEvents() {
        const payloadInput = document.getElementById('payload-input');
        if (payloadInput) {
            payloadInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.executePayload(true);
                }
            });
        }

        // Module Celebration Modal Close Button
        const closeCelebBtn = document.getElementById('close-celebration-btn');
        if (closeCelebBtn) {
            closeCelebBtn.addEventListener('click', () => this.closeModuleCelebration());
        }

        // Header Progress Container (Click to view victory celebration if complete)
        const progressContainer = document.getElementById('compact-progress-container');
        if (progressContainer) {
            progressContainer.addEventListener('click', () => {
                const totalLabs = this.moduleConfig.labs.length;
                const completedCount = this.moduleConfig.labs.filter(l => this.stateManager.isLabComplete(l)).length;
                if (completedCount === totalLabs && totalLabs > 0) {
                    this.showModuleCelebration();
                } else {
                    this.showToast('Module In Progress', `You have cleared ${completedCount} of ${totalLabs} labs. Master all to unlock the victory celebration!`, 'cyan');
                }
            });
        }
    }

    renderModuleHeader() {
        const meta = this.moduleConfig.moduleMetadata;
        const moduleTitleEl = document.getElementById('header-module-title');
        if (moduleTitleEl) {
            moduleTitleEl.textContent = meta.name;
        }
        const cockpitModName = document.getElementById('cockpit-module-name');
        if (cockpitModName) {
            cockpitModName.textContent = meta.name;
        }
        const moduleTaglineEl = document.getElementById('header-module-tagline');
        if (moduleTaglineEl) {
            moduleTaglineEl.textContent = meta.tagline;
        }
    }

    renderCommonMission() {
        const mission = this.moduleConfig.moduleMetadata.commonMission;
        const container = document.getElementById('common-mission-card');
        if (!container || !mission) return;

        container.innerHTML = `
      <div class="flex items-center justify-between mb-2">
        <div class="flex items-center gap-2 text-xs font-semibold text-emerald-400">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
          <span>${escapeHtml(mission.title)}</span>
        </div>
        <span class="text-[10px] font-mono text-slate-500">${escapeHtml(mission.badge)}</span>
      </div>
      <p class="text-xs text-slate-300 leading-relaxed">${mission.description}</p>
      <div class="mt-2.5 px-2.5 py-1.5 rounded bg-slate-950 border border-slate-800 font-mono text-xs text-emerald-400 flex items-center justify-between">
        <span>${escapeHtml(mission.targetPath)}</span>
        <span class="text-[10px] text-slate-500">${escapeHtml(mission.targetLabel)}</span>
      </div>
    `;
    }

    renderFundamentals() {
        const fund = this.moduleConfig.fundamentals;
        const container = document.getElementById('fundamentals-pillars');
        if (!container || !fund || !fund.pillars) return;

        container.innerHTML = fund.pillars.map(p => `
          <div class="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800/90">
            <div class="text-[11px] font-mono font-bold uppercase tracking-wider ${p.color || 'text-sky-400'} mb-1">
              ${escapeHtml(p.number)}. ${escapeHtml(p.title)}
            </div>
            <p class="text-xs text-slate-300 leading-relaxed">
              ${p.description}
            </p>
          </div>
        `).join('');
    }

    renderPipelineLabels() {
        const slug = this.moduleConfig.moduleMetadata.slug;
        const l1 = document.getElementById('pipe-label-1');
        const l2 = document.getElementById('pipe-label-2');
        const l3 = document.getElementById('pipe-label-3');
        const l4 = document.getElementById('pipe-label-4');

        if (slug === 'command-injection') {
            if (l1) l1.textContent = '01. HTTP Parameter';
            if (l2) l2.textContent = '02. Shell Sanitizer';
            if (l3) l3.textContent = '03. Shell Command Join';
            if (l4) l4.textContent = '04. OS Execution (/bin/sh)';
        } else if (slug === 'authentication') {
            if (l1) l1.textContent = '01. Auth Input / Header';
            if (l2) l2.textContent = '02. Guard / Limiter';
            if (l3) l3.textContent = '03. Account & Token';
            if (l4) l4.textContent = '04. Server Reply';
        } else {
            if (l1) l1.textContent = '01. HTTP Query';
            if (l2) l2.textContent = '02. Filter / Decode';
            if (l3) l3.textContent = '03. Path Join';
            if (l4) l4.textContent = '04. OS Syscall open()';
        }
    }

    selectLab(index, updateHistory = true) {
        if (index < 0 || index >= this.moduleConfig.labs.length) return;
        this.currentView = 'lab';
        this.activeLabIndex = index;

        // Switch main workspace view: show lab cockpit, hide exploit playground
        const labView = document.getElementById('lab-cockpit-view');
        const playgroundView = document.getElementById('playground-view-container');
        if (labView) labView.classList.remove('hidden');
        if (playgroundView) playgroundView.classList.add('hidden');

        if (updateHistory) {
            this.router.setRoute(this.moduleConfig.moduleMetadata.slug, index);
        }

        const lab = this.moduleConfig.labs[index];

        // Close sidebar drawer if open
        const sidebarDrawer = document.getElementById('sidebar-drawer');
        const sidebarBackdrop = document.getElementById('sidebar-backdrop');
        if (sidebarDrawer) sidebarDrawer.classList.add('-translate-x-[120%]');
        if (sidebarBackdrop) sidebarBackdrop.classList.add('hidden');

        // Cockpit Lab Pill & Dropdown Label
        const cockpitLabPill = document.getElementById('cockpit-lab-pill');
        if (cockpitLabPill) {
            cockpitLabPill.textContent = `Lab ${lab.number}: ${lab.title}`;
        }
        const pickerLabel = document.getElementById('lab-picker-label');
        if (pickerLabel) {
            pickerLabel.textContent = `Lab ${lab.number}: ${lab.title}`;
        }

        // Lab Specific Vulnerability & Analogy Cards
        const vulnSummaryEl = document.getElementById('lab-vulnerability-summary');
        if (vulnSummaryEl) {
            vulnSummaryEl.textContent = lab.vulnerabilitySummary || (lab.bullets && lab.bullets[0]) || '';
        }
        const analogySummaryEl = document.getElementById('lab-analogy-summary');
        if (analogySummaryEl) {
            analogySummaryEl.textContent = lab.labAnalogy || '';
        }

        // Render Companion Mascot & Narrative Continuity Bridge
        const labProg = this.stateManager.getLabProgress(lab.id);
        const initialMood = labProg.sandboxSolved ? 'solved' : 'briefing';
        this.renderCompanionStory(lab, initialMood);

        // Header info
        const badgeEl = document.getElementById('lab-badge');
        const numEl = document.getElementById('lab-number');
        const titleEl = document.getElementById('lab-title');

        if (badgeEl) {
            badgeEl.className = lab.level === 'APPRENTICE'
                ? 'px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                : lab.level === 'EXPERT'
                    ? 'px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase tracking-wider bg-rose-500/15 text-rose-300 border border-rose-500/30'
                    : 'px-2.5 py-0.5 rounded text-[11px] font-mono font-bold uppercase tracking-wider bg-purple-500/15 text-purple-300 border border-purple-500/30';
            badgeEl.textContent = lab.level;
        }
        if (numEl) {
            numEl.textContent = `LAB ${lab.number} OF ${String(this.moduleConfig.labs.length).padStart(2, '0')}`;
        }
        if (titleEl) {
            titleEl.textContent = lab.title;
        }

        // Stage 2 Concept Bullets
        const bulletsEl = document.getElementById('concept-bullets');
        if (bulletsEl) {
            bulletsEl.innerHTML = lab.bullets.map(b => `
        <li class="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300 flex items-start gap-2">
          <span class="text-cyan-400 font-mono font-bold shrink-0 mt-0.5">▸</span>
          <span class="leading-relaxed">${b}</span>
        </li>
      `).join('');
        }

        // Stepped Hints: reset when switching labs
        this.hintStep = 0;
        this.stateManager.state.hintVisible = false;
        this.renderHintBox(lab);

        // Per-Lab Just-In-Time Concept Intro, Step-by-Step ScenePlayer & Interactive Concept Sim
        if (this.activeScenePlayer) {
            this.activeScenePlayer.pause();
            this.activeScenePlayer = null;
        }
        const sceneSection = document.getElementById('lab-scene-section');
        const sceneTitleEl = document.getElementById('lab-scene-title');
        const conceptIntroEl = document.getElementById('lab-concept-intro');
        const sceneCueEl = document.getElementById('lab-scene-cue');
        const sceneHost = document.getElementById('lab-scene-host');
        const simBlockEl = document.getElementById('lab-concept-sim-block');
        const simTitleEl = document.getElementById('lab-concept-sim-title');
        const simDescEl = document.getElementById('lab-concept-sim-desc');
        const simHostEl = document.getElementById('lab-concept-sim-host');

        if (sceneSection && sceneHost) {
            if (lab.scene || lab.conceptSim) {
                sceneSection.classList.remove('hidden');
                if (sceneTitleEl) {
                    sceneTitleEl.textContent = lab.conceptTitle
                        ? `New Concept First: ${lab.conceptTitle}`
                        : 'See How It Works';
                }
                if (conceptIntroEl) {
                    if (lab.conceptIntro) {
                        conceptIntroEl.innerHTML = lab.conceptIntro;
                        conceptIntroEl.classList.remove('hidden');
                    } else {
                        conceptIntroEl.innerHTML = '';
                        conceptIntroEl.classList.add('hidden');
                    }
                }
                if (sceneCueEl) {
                    sceneCueEl.innerHTML = lab.sceneCue
                        ? `<strong class="text-cyan-300">Watch for:</strong> ${escapeHtml(lab.sceneCue)}`
                        : '';
                }
                sceneHost.innerHTML = '';
                if (lab.scene) {
                    this.activeScenePlayer = new ScenePlayer(sceneHost, lab.scene);
                }
                if (simBlockEl && simHostEl) {
                    if (lab.conceptSim) {
                        simBlockEl.classList.remove('hidden');
                        if (simTitleEl) simTitleEl.textContent = lab.conceptSimTitle || 'Try It Yourself';
                        if (simDescEl) simDescEl.textContent = lab.conceptSimDesc || '';
                        simHostEl.innerHTML = '';
                        new lab.conceptSim(simHostEl);
                    } else {
                        simBlockEl.classList.add('hidden');
                        simHostEl.innerHTML = '';
                    }
                }
            } else {
                sceneSection.classList.add('hidden');
                sceneHost.innerHTML = '';
                if (simHostEl) simHostEl.innerHTML = '';
            }
        }

        // Stage 2b: Optional Custom Interactive Workbench (e.g. Real Storefront Login + Hacker Terminal)
        const customWbEl = document.getElementById('lab-custom-workbench');
        const stdBuilderEl = document.getElementById('standard-request-builder');
        const livePipeEl = document.getElementById('live-pipeline-section');
        const dualTelEl = document.getElementById('dual-telemetry-section');
        if (livePipeEl) livePipeEl.classList.toggle('hidden', Boolean(lab.hidePipelineTelemetry));
        if (dualTelEl) dualTelEl.classList.toggle('hidden', Boolean(lab.hidePipelineTelemetry));

        if (customWbEl) {
            if (lab.customWorkbench) {
                customWbEl.classList.remove('hidden');
                customWbEl.innerHTML = '';
                new lab.customWorkbench(customWbEl, (rawPayload) => {
                    const pInp = document.getElementById('payload-input');
                    if (pInp) pInp.value = rawPayload;
                    this.executePayload(true);
                }, lab);
                if (stdBuilderEl) stdBuilderEl.classList.toggle('hidden', Boolean(lab.hideRawRequestBar));
            } else {
                customWbEl.classList.add('hidden');
                customWbEl.innerHTML = '';
                if (stdBuilderEl) stdBuilderEl.classList.remove('hidden');
            }
        } else if (stdBuilderEl) {
            stdBuilderEl.classList.remove('hidden');
        }

        // Stage 3: Dynamic Request Builder Bar
        const methodBadge = document.getElementById('http-method-badge');
        const endpointPrefix = document.getElementById('http-endpoint-prefix');
        if (methodBadge) methodBadge.textContent = lab.httpMethod || 'GET';
        if (endpointPrefix) endpointPrefix.textContent = lab.endpointPrefix || '/image?filename=';

        const defaultProbe = lab.probes[0]?.value || '218.png';
        const payloadInput = document.getElementById('payload-input');
        if (payloadInput) payloadInput.value = defaultProbe;

        const backendFilename = document.getElementById('backend-filename');
        if (backendFilename) backendFilename.textContent = lab.backendFile;

        const chipsEl = document.getElementById('probe-chips');
        if (chipsEl) {
            chipsEl.innerHTML = lab.probes.map((probe) => {
                const isExploit = probe.isExploit || probe.label.startsWith('⚡');
                const chipClass = isExploit
                    ? 'bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 hover:text-white border-rose-500/40 font-semibold shadow-sm'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-emerald-300 border-slate-700/80';

                return `
          <button 
            type="button"
            data-probe-val="${escapeHtml(probe.value)}"
            class="probe-chip-btn px-2.5 py-1 rounded-md text-[11px] font-mono border transition-colors ${chipClass}"
          >
            ${escapeHtml(probe.label)}
          </button>
        `;
            }).join('');

            chipsEl.querySelectorAll('.probe-chip-btn').forEach(btn => {
                btn.onclick = () => {
                    const val = btn.getAttribute('data-probe-val');
                    if (payloadInput) payloadInput.value = val;
                    this.executePayload(true);
                };
            });
        }

        this.renderSidebar();
        this.renderQuiz();
        this.executePayload(false); // Silent run
        this.updateReadinessUI();
        this.scrollToViewTop();
    }

    showPlaygroundView() {
        this.currentView = 'playground';
        if (this.activeScenePlayer) {
            this.activeScenePlayer.pause();
        }

        // Close sidebar drawer if open
        const sidebarDrawer = document.getElementById('sidebar-drawer');
        const sidebarBackdrop = document.getElementById('sidebar-backdrop');
        if (sidebarDrawer) sidebarDrawer.classList.add('-translate-x-[120%]');
        if (sidebarBackdrop) sidebarBackdrop.classList.add('hidden');

        const cockpitLabPill = document.getElementById('cockpit-lab-pill');
        if (cockpitLabPill) {
            cockpitLabPill.textContent = 'Exploit Playground';
        }
        const pickerLabel = document.getElementById('lab-picker-label');
        if (pickerLabel) {
            pickerLabel.textContent = '🎯 Exploit Playground';
        }

        // Switch main workspace view: hide lab cockpit, show exploit playground
        const labView = document.getElementById('lab-cockpit-view');
        const playgroundView = document.getElementById('playground-view-container');
        if (labView) labView.classList.add('hidden');
        if (playgroundView) playgroundView.classList.remove('hidden');

        this.renderSidebar();
        this.renderArena();
        this.scrollToViewTop();
    }

    renderSidebar() {
        const container = document.getElementById('lab-list');
        if (!container) return;

        const labsHtml = this.moduleConfig.labs.map((lab, idx) => {
            const isActive = this.currentView === 'lab' && idx === this.activeLabIndex;
            const complete = this.stateManager.isLabComplete(lab);

            const badgeColor = lab.level === 'APPRENTICE'
                ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                : lab.level === 'EXPERT'
                    ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                    : 'bg-purple-500/10 text-purple-400 border-purple-500/20';

            let stateIndicator = '';
            if (complete) {
                stateIndicator = '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">READY</span>';
            } else if (isActive) {
                stateIndicator = '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">ACTIVE</span>';
            }

            const activeStyles = isActive
                ? 'bg-slate-800/90 border-cyan-500/60 shadow-lg shadow-cyan-500/5'
                : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800/80 hover:border-slate-700';

            return `
        <button 
          type="button"
          data-lab-index="${idx}"
          class="sidebar-lab-btn w-full text-left p-3 rounded-xl border transition-all ${activeStyles}"
        >
          <div class="flex items-center justify-between gap-1 mb-1.5">
            <div class="flex items-center gap-1.5">
              <span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${badgeColor}">
                ${lab.level === 'APPRENTICE' ? 'APP' : lab.level === 'EXPERT' ? 'EXP' : 'PRAC'}
              </span>
              <span class="text-[10px] font-mono text-slate-400">LAB ${lab.number}</span>
            </div>
            ${stateIndicator}
          </div>
          <div class="text-xs font-semibold text-slate-100 line-clamp-2">${escapeHtml(lab.title)}</div>
        </button>
      `;
        }).join('');

        // Dedicated Exploit Playground Sidebar Item
        const isPlaygroundActive = this.currentView === 'playground';
        const solvedTotal = this.arenaConfig.filter(s => this.stateManager.getArenaState(s).solved).length;
        const allPlaygroundSolved = solvedTotal === this.arenaConfig.length;

        const playgroundActiveStyles = isPlaygroundActive
            ? 'bg-slate-800/90 border-rose-500/70 shadow-lg shadow-rose-500/10'
            : 'bg-slate-900/60 hover:bg-slate-900 border-slate-800/80 hover:border-slate-700';

        const playgroundItemHtml = `
      <div class="mt-4 pt-4 border-t border-slate-800/80">
        <div class="flex items-center justify-between px-1 mb-2">
          <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-rose-400">Practical Challenge</span>
          <span class="text-[10px] font-mono text-slate-500">${solvedTotal}/${this.arenaConfig.length} Solved</span>
        </div>
        <button 
          type="button"
          id="sidebar-playground-btn"
          class="w-full text-left p-3 rounded-xl border transition-all ${playgroundActiveStyles}"
        >
          <div class="flex items-center justify-between gap-1 mb-1.5">
            <div class="flex items-center gap-1.5">
              <span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border bg-rose-500/10 text-rose-400 border-rose-500/30">
                PRACTICE
              </span>
            </div>
            ${allPlaygroundSolved
                ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">COMPLETED</span>'
                : isPlaygroundActive
                    ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-semibold bg-rose-500/20 text-rose-300 border border-rose-500/30">ACTIVE</span>'
                    : ''}
          </div>
          <div class="text-xs font-bold text-slate-100 flex items-center gap-1.5">
            <span>🎯 Exploit Playground</span>
          </div>
          <p class="text-[11px] text-slate-400 mt-1">${this.arenaConfig.length} unassisted targets to test practical knowledge</p>
        </button>
      </div>
    `;

        container.innerHTML = labsHtml + playgroundItemHtml;

        // Wire lab click listeners
        container.querySelectorAll('.sidebar-lab-btn').forEach(btn => {
            btn.onclick = () => {
                const idx = parseInt(btn.getAttribute('data-lab-index'), 10);
                this.selectLab(idx);
            };
        });

        // Wire playground button listener
        const pgBtn = document.getElementById('sidebar-playground-btn');
        if (pgBtn) {
            pgBtn.onclick = () => this.showPlaygroundView();
        }

        // Global Module Progress Bar
        const totalLabs = this.moduleConfig.labs.length;
        const readyCount = this.moduleConfig.labs.filter(l => this.stateManager.isLabComplete(l)).length;
        const pct = Math.round((readyCount / totalLabs) * 100);

        const progText = document.getElementById('global-progress-text');
        const progBar = document.getElementById('global-progress-bar');
        if (progText) progText.textContent = `${readyCount} / ${totalLabs} Labs Ready`;
        if (progBar) progBar.style.width = `${pct}%`;

        // Cockpit Compact Progress Pill
        const compactProg = document.getElementById('compact-progress-label');
        if (compactProg) {
            compactProg.textContent = `${readyCount}/${totalLabs}`;
        }

        // Populate Scalable Header Lab Dropdown Picker (#lab-picker-list)
        const pickerList = document.getElementById('lab-picker-list');
        if (pickerList) {
            pickerList.innerHTML = this.moduleConfig.labs.map((l, idx) => {
                const isCurrent = this.currentView === 'lab' && idx === this.activeLabIndex;
                const complete = this.stateManager.isLabComplete(l);
                const activeClass = isCurrent
                    ? 'bg-slate-800 text-cyan-300 font-bold border-l-2 border-cyan-400'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white';
                const statusBadge = complete
                    ? '<span class="text-[10px] font-mono text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30">✓ READY</span>'
                    : '<span class="text-[10px] font-mono text-slate-500">PENDING</span>';

                return `
                    <button type="button" data-picker-idx="${idx}"
                        class="lab-picker-item w-full text-left px-3 py-2.5 rounded-lg flex items-center justify-between gap-2 transition-colors ${activeClass}">
                        <div class="flex items-center gap-2 min-w-0">
                            <span class="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-400">
                                ${l.number}
                            </span>
                            <span class="text-xs truncate">${escapeHtml(l.title)}</span>
                        </div>
                        ${statusBadge}
                    </button>
                `;
            }).join('');

            pickerList.querySelectorAll('.lab-picker-item').forEach(btn => {
                btn.onclick = () => {
                    const idx = parseInt(btn.getAttribute('data-picker-idx'), 10);
                    this.selectLab(idx);
                    document.getElementById('lab-picker-dropdown')?.classList.add('hidden');
                };
            });
        }

        // Stepper Dots in Top Cockpit Bar
        const stepperDots = document.getElementById('stepper-dots');
        if (stepperDots) {
            stepperDots.innerHTML = this.moduleConfig.labs.map((l, i) => {
                const isCurrent = this.currentView === 'lab' && i === this.activeLabIndex;
                const isSolved = this.stateManager.isLabComplete(l);
                let dotColor = 'bg-slate-700 hover:bg-slate-500';
                if (isSolved) dotColor = 'bg-emerald-400 hover:bg-emerald-300';
                else if (isCurrent) dotColor = 'bg-cyan-400 ring-2 ring-cyan-400/40';

                return `<button type="button" data-dot-idx="${i}" class="w-2.5 h-2.5 rounded-full transition-all ${dotColor}" title="Lab ${l.number}: ${escapeHtml(l.title)}"></button>`;
            }).join('');

            stepperDots.querySelectorAll('button').forEach(btn => {
                btn.onclick = () => {
                    const idx = parseInt(btn.getAttribute('data-dot-idx'), 10);
                    this.selectLab(idx);
                };
            });
        }

        // Stepper Previous / Next Buttons
        const prevBtn = document.getElementById('prev-lab-btn');
        const nextBtn = document.getElementById('next-lab-btn');
        if (prevBtn) prevBtn.disabled = this.activeLabIndex <= 0;
        if (nextBtn) nextBtn.disabled = this.activeLabIndex >= this.moduleConfig.labs.length - 1;

        // Render Collapsed 52px Icon Rail (#sidebar-rail)
        const railContainer = document.getElementById('sidebar-rail');
        if (railContainer) {
            const railHtml = this.moduleConfig.labs.map((lab, idx) => {
                const isActive = this.currentView === 'lab' && idx === this.activeLabIndex;
                const complete = this.stateManager.isLabComplete(lab);

                let borderClass = 'border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 bg-slate-900/60';
                let pipBadge = '';
                if (complete) {
                    borderClass = 'border-emerald-500/50 text-emerald-300 bg-emerald-950/40 shadow-sm';
                    pipBadge = '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-slate-950"></span>';
                } else if (isActive) {
                    borderClass = 'border-cyan-400 text-cyan-200 bg-cyan-950/50 shadow-md shadow-cyan-500/20';
                    pipBadge = '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-cyan-400 border border-slate-950 animate-pulse"></span>';
                }

                return `
                  <button type="button" data-lab-index="${idx}" title="${escapeHtml(lab.title)}"
                          class="rail-lab-btn relative w-9 h-9 rounded-lg border flex items-center justify-center font-mono text-xs font-bold transition-all ${borderClass}">
                    <span>${lab.number}</span>
                    ${pipBadge}
                  </button>
                `;
            }).join('');

            let pgBorder = 'border-slate-800 text-rose-400/80 hover:text-rose-300 hover:border-rose-700/60 bg-slate-900/60';
            let pgPip = '';
            if (allPlaygroundSolved) {
                pgBorder = 'border-emerald-500/50 text-emerald-300 bg-emerald-950/40 shadow-sm';
                pgPip = '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-500 border border-slate-950"></span>';
            } else if (isPlaygroundActive) {
                pgBorder = 'border-rose-500 text-rose-200 bg-rose-950/50 shadow-md shadow-rose-500/20';
                pgPip = '<span class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-400 border border-slate-950 animate-pulse"></span>';
            }

            const railPlayground = `
              <div class="w-7 h-[1px] bg-slate-800/80 my-1"></div>
              <button type="button" id="rail-playground-btn" title="Exploit Playground (${solvedTotal}/${this.arenaConfig.length} Solved)"
                      class="relative w-9 h-9 rounded-lg border flex items-center justify-center text-sm font-bold transition-all ${pgBorder}">
                <span>🎯</span>
                ${pgPip}
              </button>
            `;

            railContainer.innerHTML = railHtml + railPlayground;

            railContainer.querySelectorAll('.rail-lab-btn').forEach(btn => {
                btn.onclick = () => {
                    const idx = parseInt(btn.getAttribute('data-lab-index'), 10);
                    this.selectLab(idx);
                };
            });

            const railPgBtn = document.getElementById('rail-playground-btn');
            if (railPgBtn) railPgBtn.onclick = () => this.showPlaygroundView();
        }
    }

    renderQuiz() {
        const lab = this.moduleConfig.labs[this.activeLabIndex];
        this.quizEngine.render('quiz-container', 'quiz-score-label', lab, (poolIdx, optionIdx) => {
            this.quizEngine.recordAnswer(lab, poolIdx, optionIdx);
            this.renderQuiz();
            this.renderSidebar();
            this.updateReadinessUI();

            if (this.stateManager.isLabComplete(lab)) {
                this.showToast('Lab Readiness Unlocked!', `You are ready to solve "${lab.title}" on PortSwigger Academy.`, 'emerald');
                this.checkModuleCompletion(true);
            }
        });
    }

    reshuffleQuizPool() {
        const lab = this.moduleConfig.labs[this.activeLabIndex];
        this.stateManager.reshuffleLabQuiz(lab);
        this.renderQuiz();
        this.renderSidebar();
        this.updateReadinessUI();
        this.showToast('Questions Shuffled', 'Loaded two fresh questions to test your understanding.', 'cyan');
    }

    executePayload(userTriggered = true) {
        const lab = this.moduleConfig.labs[this.activeLabIndex];
        const inputEl = document.getElementById('payload-input');
        if (!inputEl) return;
        const rawInput = inputEl.value;

        const result = lab.simulate(rawInput);
        const prog = this.stateManager.getLabProgress(lab.id);

        // Check if exploit / target was reached
        const isExploitHit = !result.blocked && (
            result.canonicalPath === '/etc/passwd' ||
            result.isTarget ||
            result.steps?.some(s => s.isTarget)
        );

        // Update Interactive Companion Mascot Mood & Speech
        if (!userTriggered) {
            // Silent baseline run: the learner has not tried anything yet, so just brief them.
            this.renderCompanionStory(lab, prog.sandboxSolved ? 'solved' : 'briefing');
            this.hideLiveFeedback();
        } else {
            let mood = 'probe';
            if (isExploitHit) {
                mood = 'solved';
            } else if (result.blocked || result.companionMood === 'blocked') {
                mood = 'blocked';
            }
            const message = result.companionMessage || (mood === 'probe' ? this.describeProbe(result) : null);
            this.renderCompanionStory(lab, mood, message);
            this.showLiveFeedback(mood);
        }

        if (isExploitHit && !prog.sandboxSolved) {
            prog.sandboxSolved = true;
            this.stateManager.save();
            const successMsg = `Goal reached: ${this.getSandboxGoal(lab)}. Answer the 2 quiz questions to unlock the official lab!`;
            this.showToast('Target Executed!', successMsg, 'emerald');
            this.renderSidebar();
            this.updateReadinessUI();
            this.checkModuleCompletion(true);
        }

        // 1. Render Backend Source Code
        const codeEl = document.getElementById('backend-code-view');
        if (codeEl) {
            codeEl.innerHTML = lab.codeLines.map(line => {
                const isExecuted = result.activeLines.includes(line.num);
                const isBlockLine = result.blocked && isExecuted && line.num === result.activeLines[result.activeLines.length - 1];

                let lineStyle = 'text-slate-500 opacity-60';
                let indicator = '&nbsp;&nbsp;';

                if (isBlockLine) {
                    lineStyle = 'bg-rose-500/15 text-rose-300 font-bold border-l-2 border-rose-500 pl-2';
                    indicator = '🚫';
                } else if (isExecuted) {
                    lineStyle = 'bg-cyan-500/10 text-cyan-200 border-l-2 border-cyan-400 pl-2';
                    indicator = '▶&nbsp;';
                } else if (line.comment) {
                    lineStyle = 'text-amber-400/80 italic';
                }

                return `
          <div class="flex items-center gap-2 py-0.5 px-1 rounded transition-colors ${lineStyle}">
            <span class="w-6 text-right select-none font-mono text-[10px] text-slate-600">${line.num}</span>
            <span class="select-none font-mono text-[10px] w-4">${indicator}</span>
            <pre class="font-mono text-xs overflow-x-auto"><code>${escapeHtml(line.code)}</code></pre>
          </div>
        `;
            }).join('');
        }

        // 2. Render Step-by-Step String Transformation Trace
        const stepsEl = document.getElementById('transformation-steps');
        const verdictBadge = document.getElementById('trace-verdict-badge');

        if (verdictBadge) {
            if (result.blocked) {
                verdictBadge.textContent = 'BLOCKED BY FILTER';
                verdictBadge.className = 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300';
            } else if (isExploitHit) {
                verdictBadge.textContent = result.verdictLabel || 'EXPLOIT SUCCESSFUL';
                verdictBadge.className = 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300';
            } else if (result.verdictLabel) {
                verdictBadge.textContent = result.verdictLabel;
                const isNotFound = /404|NOT FOUND/i.test(result.verdictLabel);
                verdictBadge.className = isNotFound
                    ? 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-800 text-slate-300 border border-slate-700'
                    : 'px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30';
            } else {
                verdictBadge.textContent = 'NORMAL REQUEST';
                verdictBadge.className = 'px-2 py-0.5 rounded text-[10px] font-mono bg-slate-800 text-slate-300';
            }
        }

        if (stepsEl) {
            stepsEl.innerHTML = result.steps.map((step) => {
                let badgeClass = 'bg-slate-900 border-slate-800 text-slate-400';
                if (step.status === 'blocked') {
                    badgeClass = 'bg-rose-950/60 border-rose-500/40 text-rose-300 font-bold';
                } else if (step.status === 'bypassed') {
                    badgeClass = 'bg-amber-950/60 border-amber-500/40 text-amber-300 font-bold';
                } else if (step.isTarget) {
                    badgeClass = 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300 font-bold';
                } else if (step.highlight) {
                    badgeClass = 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300';
                }

                return `
          <div class="p-2.5 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 ${badgeClass}">
            <span class="text-[11px] font-mono text-slate-400 font-medium">${escapeHtml(step.label)}</span>
            <span class="font-mono text-xs text-slate-100 break-all select-all">${escapeHtml(step.value)}</span>
          </div>
        `;
            }).join('');
        }

        // 3. Update Pipeline Static Nodes
        this.pipelineTracer.updateStaticNodes({ rawInput, result });

        // 4. Output / HTTP Response Inspector
        const statusBadge = document.getElementById('http-status-badge');
        const previewEl = document.getElementById('http-response-preview');

        if (result.blocked) {
            if (statusBadge) {
                statusBadge.textContent = result.statusCode || '403 Forbidden';
                statusBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-rose-500/20 text-rose-300';
            }
            if (previewEl) {
                previewEl.textContent = result.output || `HTTP/1.1 ${result.statusCode || '403 Forbidden'}\nContent-Type: text/plain; charset=utf-8\nX-Content-Type-Options: nosniff\n\n${result.blockReason || 'Request blocked by input filter.'}`;
            }
        } else if (result.output) {
            // Direct stdout, latency logs, collaborator records, or simulated HTTP responses
            if (statusBadge) {
                const code = result.statusCode || '200 OK';
                const is200 = code.startsWith('200');
                if (isExploitHit) {
                    statusBadge.textContent = is200 ? '200 OK (FLAG HIT)' : `${code} (LEAK HIT)`;
                    statusBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-500/40';
                } else if (!is200) {
                    statusBadge.textContent = code;
                    const isAmber = code.startsWith('302') || code.startsWith('400');
                    statusBadge.className = isAmber
                        ? 'px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        : 'px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-300 border border-slate-700';
                } else {
                    statusBadge.textContent = '200 OK';
                    statusBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/20 text-emerald-300';
                }
            }
            if (previewEl) {
                previewEl.textContent = result.output;
            }
        } else {
            // Path traversal file outputs
            const canon = result.canonicalPath;
            const isTarget = canon === '/etc/passwd';

            if (canon === '/var/www/images/218.png') {
                if (statusBadge) {
                    statusBadge.textContent = '200 OK';
                    statusBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono bg-emerald-500/20 text-emerald-300';
                }
                if (previewEl) {
                    previewEl.textContent = 'HTTP/1.1 200 OK\nContent-Type: image/png\nContent-Length: 14820\n\n[BINARY PNG DATA: 14,820 bytes - Product Thumbnail #218]';
                }
            } else if (isTarget) {
                if (statusBadge) {
                    statusBadge.textContent = '200 OK (FLAG HIT)';
                    statusBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-emerald-500/30 text-emerald-300 border border-emerald-500/40';
                }
                if (previewEl) {
                    previewEl.textContent = 'HTTP/1.1 200 OK\nContent-Type: text/plain\nContent-Length: 184\n\nroot:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nacademy:x:1001:1001:PortSwigger Lab User:/home/academy:/bin/bash';
                }
            } else if (canon === '/var/www/html/index.php') {
                if (statusBadge) {
                    statusBadge.textContent = '200 OK';
                    statusBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono bg-cyan-500/20 text-cyan-300';
                }
                if (previewEl) {
                    previewEl.textContent = 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\n<?php\n// Shop front controller\nrequire_once __DIR__ . "/../config/db.php";\necho "<h1>Welcome to CyberShop</h1>";\n?>';
                }
            } else if (canon === '/etc/hosts') {
                if (statusBadge) {
                    statusBadge.textContent = '200 OK';
                    statusBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono bg-cyan-500/20 text-cyan-300';
                }
                if (previewEl) {
                    previewEl.textContent = 'HTTP/1.1 200 OK\nContent-Type: text/plain\n\n127.0.0.1\tlocalhost\n127.0.1.1\tweb-academy-lab.internal\n::1\t\tlocalhost ip6-localhost ip6-loopback';
                }
            } else {
                if (statusBadge) {
                    statusBadge.textContent = resolveStatusCode(result);
                    statusBadge.className = 'px-2 py-0.5 rounded text-[11px] font-mono bg-slate-800 text-slate-300';
                }
                if (previewEl) {
                    previewEl.textContent = `HTTP/1.1 404 Not Found\nContent-Type: text/plain\n\nError: ENOENT: no such file or directory, open '${canon}'`;
                }
            }
        }

        // 5. Render Virtual Tree (POSIX Filesystem, OS Shell Process Tree, or Authentication Telemetry)
        if (this.moduleConfig.moduleMetadata.slug === 'command-injection') {
            this.renderProcessTree(lab, rawInput, result, isExploitHit);
        } else if (this.moduleConfig.moduleMetadata.slug === 'authentication') {
            this.renderAuthTelemetry(lab, rawInput, result, isExploitHit);
        } else {
            this.renderVfsTree(result.canonicalPath, result.traversalSteps);
        }

        // 6. Mutating Packet Animation
        if (userTriggered) {
            this.pipelineTracer.animate({ rawInput, lab, result });
        }
    }

    getSandboxGoal(lab) {
        return lab.sandboxGoal || 'Solve the lab objective';
    }

    /** Plain-English feedback for a request that was neither blocked nor the winning exploit. */
    describeProbe(result) {
        const path = result.canonicalPath;
        if (!path) {
            const verdict = result.verdictLabel || result.filterSummary;
            return `That request went through, but it didn't reach the objective yet${verdict ? ` (server result: ${verdict})` : ''}. Open "Mutation Steps" below to see what the server did with your input, then adjust it.`;
        }

        const insideBase = path.startsWith('/var/www/images/');
        if (isServedFile(path)) {
            return insideBase
                ? 'That is a normal request: the server returned the image it was meant to. Now change the input and watch how the path moves.'
                : `Nice, you left the images folder and read ${path}! That proves you can escape. Now aim for the file in the objective.`;
        }
        if (VFS_DIRECTORIES.includes(path)) {
            return `Your path landed on the folder ${path}, but the server needs a file. Keep going and add the rest of the path.`;
        }
        return insideBase
            ? `The server looked for ${path} and found nothing. You are still inside the images folder, so think about how to get out of it.`
            : `You moved out of the images folder, but the server has no readable file at ${path}. Compare that path with the one in the objective.`;
    }

    showLiveFeedback(mood) {
        const box = document.getElementById('live-feedback');
        const mascot = document.getElementById('live-feedback-mascot');
        const text = document.getElementById('live-feedback-text');
        const speech = document.getElementById('companion-speech-bubble');
        if (!box || !mascot || !text || !speech) return;

        const border = {
            solved: 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200',
            blocked: 'bg-rose-950/40 border-rose-500/40 text-rose-200',
            probe: 'bg-cyan-950/40 border-cyan-500/40 text-cyan-100'
        }[mood];
        box.className = `flex items-center gap-3 p-3 rounded-xl border ${border}`;
        mascot.innerHTML = renderCompanionSvg({ mood, width: 44, height: 48 });
        text.textContent = speech.textContent;
    }

    hideLiveFeedback() {
        const box = document.getElementById('live-feedback');
        const text = document.getElementById('live-feedback-text');
        if (box) box.className = 'hidden';
        if (text) text.textContent = '';
    }

    renderProcessTree(lab, rawInput, result, isExploitHit) {
        const titleEl = document.getElementById('vfs-tree-title');
        const subtitleEl = document.getElementById('vfs-tree-subtitle');
        const treeEl = document.getElementById('vfs-tree');

        const fallbackModes = {
            'lab-1': 'process-spawn',
            'lab-2': 'time-delay',
            'lab-3': 'webroot-drop',
            'lab-4': 'dns-listener',
            'lab-5': 'dns-exfil'
        };
        const mode = lab.telemetryMode || fallbackModes[lab.id] || 'process-spawn';

        const headers = {
            'process-spawn': { title: 'OS Shell Process Tree', subtitle: 'Visible Stdout' },
            'time-delay': { title: 'Process & Response Stopwatch', subtitle: 'Blind Timing Channel' },
            'webroot-drop': { title: 'Web Root File Drop Monitor', subtitle: 'Writable /var/www/images/' },
            'dns-listener': { title: 'Out-of-Band DNS Listener', subtitle: 'External DNS Listener' },
            'dns-exfil': { title: 'OAST Subshell & DNS Decoder', subtitle: 'DNS Exfiltration' }
        };
        const hdr = headers[mode] || { title: 'OS Shell Process Tree', subtitle: 'Live Process Spawner' };

        if (titleEl) titleEl.textContent = hdr.title;
        if (subtitleEl) subtitleEl.textContent = hdr.subtitle;
        if (!treeEl) return;

        const hasOperator = /[;&|\n`]|\$\(/.test(rawInput);
        const isAborted = Boolean(result.blocked || (result.filterSummary && /ABORTED/i.test(result.filterSummary)));
        let injectedCmd = null;

        if (hasOperator && !isAborted) {
            const afterOp = rawInput.split(/[;&|\n]+/).slice(1).join(' ');
            const subshellMatch = /\$\(([^)]+)\)|`([^`]+)`/.exec(rawInput);
            const searchScope = `${afterOp} ${subshellMatch ? (subshellMatch[1] || subshellMatch[2] || '') : ''}`.trim();
            const cmdPatterns = [
                ['nslookup', /\bnslookup\b/],
                ['dig', /\bdig\b/],
                ['host', /\bhost\b/],
                ['curl', /\bcurl\b/],
                ['ping', /\bping\b/],
                ['sleep', /\bsleep\b/],
                ['whoami', /\bwhoami\b/],
                ['uname', /\buname\b/],
                ['id', /\bid\b/],
                ['cat', /\bcat\b/]
            ];
            if (searchScope) {
                const matched = cmdPatterns.find(([, re]) => re.test(searchScope));
                if (matched) {
                    injectedCmd = matched[0];
                } else {
                    const token = searchScope.split(/\s+/)[0];
                    if (token) injectedCmd = token;
                }
            }
        }

        if (mode === 'dns-exfil' && injectedCmd === 'nslookup' && /(?:\$\(\s*whoami\s*\)|`\s*whoami\s*`)/.test(rawInput)) {
            injectedCmd = 'nslookup $(whoami)...';
        }

        const primaryCmd = lab.backendFile.includes('stock') ? 'stockreport.sh' : 'mail -s "Feedback"';
        const isAsyncMode = mode === 'dns-listener' || mode === 'dns-exfil';

        const baseProcessHtml = `
            <!-- Root Systemd / Init -->
            <div class="px-2 py-1 rounded border border-transparent text-slate-500 flex items-center justify-between">
              <div class="flex items-center gap-1.5 truncate">
                <span>⚙️</span>
                <span>[PID 1] /sbin/init (systemd)</span>
              </div>
              <span class="text-[9px] text-slate-600">system</span>
            </div>

            <!-- Web App Service -->
            <div style="padding-left: 14px" class="pr-2 py-1 rounded border border-transparent text-slate-300 flex items-center justify-between">
              <div class="flex items-center gap-1.5 truncate">
                <span>⚡</span>
                <span>[PID 2415] web-service (${escapeHtml(lab.backendFile)})</span>
              </div>
              <span class="text-[9px] ${isAsyncMode ? 'text-cyan-400/90' : 'text-emerald-400/80'}">${isAsyncMode ? 'async worker' : 'service'}</span>
            </div>

            <!-- Spawned Shell Context -->
            <div style="padding-left: 26px" class="pr-2 py-1 rounded border border-slate-800 bg-slate-900/60 flex items-center justify-between ${result.blocked ? 'text-rose-400' : 'text-amber-300 font-semibold'}">
              <div class="flex items-center gap-1.5 truncate">
                <span>🐚</span>
                <span class="truncate">[PID 3102] /bin/sh -c "${escapeHtml(result.joinedPath || '')}"</span>
              </div>
              <span class="text-[9px] px-1.5 py-0.5 rounded shrink-0 ${result.blocked ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'}">
                ${result.blocked ? 'BLOCKED' : 'INVOKED'}
              </span>
            </div>

            <!-- Intended Primary Command -->
            <div style="padding-left: 38px" class="pr-2 py-1 rounded border border-transparent text-slate-400 flex items-center justify-between">
              <div class="flex items-center gap-1.5 truncate">
                <span>▸</span>
                <span>[PID 3103] ${escapeHtml(primaryCmd)}</span>
              </div>
              <span class="text-[9px] text-slate-500">primary</span>
            </div>

            <!-- Injected Rogue Child Process -->
            ${injectedCmd ? `
              <div style="padding-left: 38px" class="pr-2 py-1 rounded border ${isExploitHit ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 font-bold' : 'bg-rose-500/15 border-rose-500/40 text-rose-300 font-semibold'} flex items-center justify-between">
                <div class="flex items-center gap-1.5 truncate">
                  <span>💀</span>
                  <span>[PID 3104] ${escapeHtml(injectedCmd)}</span>
                </div>
                <span class="text-[9px] px-1.5 py-0.5 rounded shrink-0 ${isExploitHit ? 'bg-emerald-500/25 text-emerald-300' : 'bg-rose-500/25 text-rose-300'}">
                  ${isExploitHit ? 'TARGET HIT' : 'HIJACKED'}
                </span>
              </div>
            ` : `
              <div style="padding-left: 38px" class="pr-2 py-1 rounded border border-transparent text-slate-600 flex items-center justify-between">
                <div class="flex items-center gap-1.5 truncate">
                  <span>▫️</span>
                  <span class="italic">No secondary process spawned</span>
                </div>
                <span class="text-[9px] text-slate-600">${isAborted ? 'aborted' : 'quiescent'}</span>
              </div>
            `}
        `;

        const modeTelemetryHtml = this.renderProcessTelemetryPanel(mode, injectedCmd, isAborted, result, isExploitHit);

        treeEl.innerHTML = `
          <div class="space-y-1.5 font-mono text-xs">
            ${baseProcessHtml}
            ${modeTelemetryHtml}
          </div>
        `;
    }

    renderProcessTelemetryPanel(mode, injectedCmd, isAborted, result, isExploitHit) {
        if (mode === 'process-spawn') {
            const activeStream = isExploitHit || Boolean(injectedCmd);
            return `
              <div class="mt-2 p-2 rounded-lg border ${activeStream ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-slate-900/70 border-slate-800'} flex items-center justify-between gap-2">
                <span class="text-[10px] text-slate-400">Pipe Stream</span>
                <span class="text-[10px] px-2 py-0.5 rounded font-bold ${activeStream ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-300'}">
                  [STDOUT -&gt; HTTP RESPONSE]
                </span>
              </div>
            `;
        }

        if (mode === 'time-delay') {
            const latencyMs = typeof result.latencyMs === 'number' ? result.latencyMs : (isExploitHit ? 10024 : 42);
            const pct = Math.min(100, Math.max(4, Math.round((latencyMs / 10500) * 100)));
            const isConfirmed = latencyMs >= 9500 || isExploitHit;
            const isPartial = !isConfirmed && latencyMs >= 1000;

            const barColor = isConfirmed ? 'bg-emerald-500' : (isPartial ? 'bg-amber-500' : 'bg-slate-600');
            const textColor = isConfirmed ? 'text-emerald-300' : (isPartial ? 'text-amber-300' : 'text-slate-300');
            const badgeText = isConfirmed
                ? '⏱️ TIMING SIDE-CHANNEL CONFIRMED'
                : (isPartial
                    ? '⏳ PARTIAL DELAY (&lt; 10s TARGET)'
                    : (isAborted ? '⚡ && ABORTED (MAIL FAILED)' : '⚡ BASELINE LATENCY'));

            return `
              <div class="mt-2 p-2.5 rounded-lg border border-slate-800 bg-slate-900/80 space-y-2">
                <div class="flex items-center justify-between text-[10px]">
                  <span class="text-slate-400">stdout: <span class="text-rose-300/90 font-semibold">🔇 DISCARDED (/dev/null)</span></span>
                  <span class="font-bold ${textColor}">${latencyMs.toLocaleString('en-US')} ms</span>
                </div>
                <div class="w-full h-2 rounded-full bg-slate-950 border border-slate-800 overflow-hidden">
                  <div class="h-full ${barColor} transition-all duration-300" style="width: ${pct}%"></div>
                </div>
                <div class="flex items-center justify-between text-[10px]">
                  <span class="text-slate-500">Response Stopwatch</span>
                  <span class="px-1.5 py-0.5 rounded font-bold ${isConfirmed ? 'bg-emerald-500/20 text-emerald-300' : (isPartial ? 'bg-amber-500/20 text-amber-300' : 'bg-slate-800 text-slate-400')}">${badgeText}</span>
                </div>
              </div>
            `;
        }

        if (mode === 'webroot-drop') {
            const droppedPath = result.droppedFile || (isExploitHit ? '/var/www/images/output.txt' : null);
            const droppedName = droppedPath ? String(droppedPath).split('/').pop() : null;

            return `
              <div class="mt-2 p-2.5 rounded-lg border border-slate-800 bg-slate-900/80 space-y-1.5">
                <div class="flex items-center justify-between text-[10px] pb-1 border-b border-slate-800/80">
                  <span class="text-slate-400 font-semibold">📁 /var/www/images/</span>
                  <span class="text-slate-500">stdout: 🔇 DISCARDED</span>
                </div>
                <div class="flex items-center justify-between text-[11px] text-slate-400 px-1">
                  <span>🖼️ 218.png</span>
                  <span class="text-[9px] text-slate-500">EXISTING • 14.8 KB</span>
                </div>
                ${droppedName ? `
                  <div class="flex items-center justify-between text-[11px] px-1.5 py-1 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold">
                    <span>📄 ${escapeHtml(droppedName)}</span>
                    <span class="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200">[CREATED]</span>
                  </div>
                  <div class="text-[10px] text-cyan-300 px-1 pt-0.5 truncate">
                    ↳ Simulated Fetch: GET /image?filename=${escapeHtml(droppedName)} → 200 OK
                  </div>
                ` : `
                  <div class="text-[10px] px-1 italic ${result.blocked ? 'text-rose-300' : 'text-slate-500'}">
                    ${result.blocked ? '🚫 Blocked before shell execution — no file created' : 'No new files written to /var/www/images/'}
                  </div>
                `}
              </div>
            `;
        }

        if (mode === 'dns-listener') {
            const oastDomain = result.oastDomain || (isExploitHit ? 'collaborator.net' : null);
            return `
              <div class="mt-2 space-y-1.5">
                <div class="px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900/80 flex items-center justify-between text-[10px]">
                  <span class="text-slate-400">HTTP Worker</span>
                  <span class="text-cyan-300 font-semibold">200 OK immediately (4 ms)</span>
                </div>
                ${result.readOnlyError ? `
                  <div class="p-2 rounded-lg border border-rose-500/40 bg-rose-950/30 text-[10px] text-rose-300 space-y-0.5">
                    <div class="font-bold">⚠️ Background stderr:</div>
                    <div class="break-all text-rose-200/90">${escapeHtml(result.readOnlyError)}</div>
                  </div>
                ` : ''}
                <div class="p-2.5 rounded-lg border ${oastDomain ? 'border-emerald-500/40 bg-emerald-950/30' : 'border-slate-800 bg-slate-900/80'} space-y-1">
                  <div class="flex items-center justify-between text-[10px]">
                    <span class="text-slate-400 font-semibold">Outbound DNS Listener</span>
                    <span class="px-1.5 py-0.5 rounded font-bold ${oastDomain ? 'bg-emerald-500/20 text-emerald-300' : 'bg-slate-800 text-slate-500'}">
                      ${oastDomain ? '📡 DNS A-RECORD RECEIVED' : 'IDLE (UDP:53)'}
                    </span>
                  </div>
                  ${oastDomain ? `
                    <div class="text-[11px] text-emerald-300 font-bold break-all">
                      Server → UDP:53 DNS Query → ${escapeHtml(oastDomain)}
                    </div>
                  ` : `
                    <div class="text-[10px] text-slate-500 italic">No outbound DNS queries captured by the external listener.</div>
                  `}
                </div>
              </div>
            `;
        }

        if (mode === 'dns-exfil') {
            const exfilVal = result.exfiltratedValue || (isExploitHit ? 'peter-exfil' : null);
            const oastDomain = result.oastDomain || (exfilVal ? `${exfilVal}.collaborator.net` : null);
            return `
              <div class="mt-2 p-2.5 rounded-lg border ${exfilVal ? 'border-emerald-500/40 bg-emerald-950/25' : 'border-slate-800 bg-slate-900/80'} space-y-1.5">
                <div class="flex items-center justify-between text-[10px] pb-1 border-b border-slate-800/80">
                  <span class="text-slate-400 font-semibold">Subshell &amp; DNS Decoder</span>
                  <span class="text-cyan-300">200 OK (Async)</span>
                </div>
                <div class="text-[10px] flex items-center justify-between gap-2">
                  <span class="text-slate-400">1. Subshell $(whoami)</span>
                  <span class="font-bold ${exfilVal ? 'text-cyan-300' : 'text-slate-500 italic'}">
                    ${exfilVal ? `"${escapeHtml(exfilVal)}"` : 'Not evaluated'}
                  </span>
                </div>
                <div class="text-[10px] flex items-center justify-between gap-2">
                  <span class="text-slate-400">2. UDP:53 DNS Query</span>
                  <span class="font-bold break-all text-right ${exfilVal ? 'text-emerald-300' : (oastDomain ? 'text-amber-300' : 'text-slate-500 italic')}">
                    ${oastDomain ? escapeHtml(oastDomain) : 'Waiting...'}
                  </span>
                </div>
                ${exfilVal ? `
                  <div class="mt-1 px-2 py-1 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold flex items-center justify-between">
                    <span>🔓 DECODED SECRET</span>
                    <span>${escapeHtml(exfilVal)}</span>
                  </div>
                ` : (oastDomain ? `
                  <div class="mt-1 px-2 py-1 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px]">
                    ⚠️ Static lookup only — embed $(whoami) as subdomain prefix
                  </div>
                ` : '')}
              </div>
            `;
        }

        return '';
    }

    renderAuthTelemetry(lab, rawInput, result, isExploitHit) {
        const titleEl = document.getElementById('vfs-tree-title');
        const subtitleEl = document.getElementById('vfs-tree-subtitle');
        const treeEl = document.getElementById('vfs-tree');

        const isRunner = lab.authMode === 'attempt-runner';
        if (titleEl) titleEl.textContent = isRunner ? 'Attempt Runner Telemetry' : 'Request & Session Telemetry';
        if (subtitleEl) subtitleEl.textContent = lab.filterBadge || (isRunner ? '10-Item Batch Inspector' : 'Live Auth Inspector');
        if (!treeEl) return;

        const panel = result.authPanel || {};
        const rows = Array.isArray(panel.rows) ? panel.rows : null;
        const inboxMessages = Array.isArray(panel.inboxMessages) ? panel.inboxMessages : [];
        const attackerLogs = Array.isArray(panel.attackerLogs) ? panel.attackerLogs : [];

        const modePill = isRunner
            ? '<span class="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-[10px]">ATTEMPT RUNNER</span>'
            : '<span class="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px]">REQUEST EDITOR</span>';

        const statusBadge = isExploitHit
            ? '<span class="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold">SOLVED</span>'
            : result.blocked
                ? '<span class="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold">BLOCKED</span>'
                : '<span class="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 text-[10px]">OBSERVING</span>';

        const runnerHtml = rows ? `
          <div class="rounded-xl bg-slate-900/90 border border-slate-800 overflow-hidden">
            <div class="px-3 py-1.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-[10px] text-slate-400">
              <span class="font-bold text-slate-200">${escapeHtml(panel.title || 'Batch Attempt Log')}</span>
              <span>${rows.length} entries</span>
            </div>
            <div class="divide-y divide-slate-800/70 max-h-[210px] overflow-y-auto">
              ${rows.map(r => {
                  const rowCls = r.isMatch
                      ? 'bg-emerald-950/50 text-emerald-200'
                      : r.highlight
                          ? 'bg-amber-950/40 text-amber-200'
                          : r.blocked
                              ? 'bg-rose-950/30 text-rose-300 opacity-80'
                              : 'text-slate-300';
                  return `
                    <div class="px-2.5 py-1.5 text-[10px] grid grid-cols-12 gap-1 items-center ${rowCls}">
                      <span class="col-span-1 text-slate-500">#${r.index}</span>
                      <span class="col-span-4 font-bold truncate" title="${escapeHtml(r.candidate)}">${escapeHtml(r.candidate)}</span>
                      <span class="col-span-2 text-right font-semibold ${r.latencyMs > 200 ? 'text-amber-300' : 'text-slate-400'}">${r.latencyMs} ms</span>
                      <span class="col-span-2 text-right text-slate-400">${r.bytes} B</span>
                      <span class="col-span-3 truncate text-right ${r.isMatch ? 'text-emerald-300 font-bold' : r.highlight ? 'text-amber-300 font-bold' : ''}" title="${escapeHtml(r.snippet)}">${escapeHtml(r.extra || r.status)}</span>
                    </div>`;
              }).join('')}
            </div>
          </div>
        ` : '';

        const inboxHtml = lab.hasInbox ? `
          <div class="p-2.5 rounded-xl bg-slate-900/80 border border-cyan-500/30 space-y-1.5">
            <div class="flex items-center justify-between text-[10px]">
              <span class="font-bold text-cyan-300">📧 Customer Email Inbox (wiener)</span>
              <span class="text-slate-400">${inboxMessages.length} msg</span>
            </div>
            ${inboxMessages.length > 0 ? inboxMessages.map(m => `
              <div class="p-2 rounded-lg bg-slate-950 border border-slate-800 space-y-1 text-[10px]">
                <div class="text-slate-200 font-semibold">${escapeHtml(m.subject)}</div>
                <div class="text-emerald-300 break-all">${escapeHtml(m.link)}</div>
                <div class="text-slate-400">${escapeHtml(m.body)}</div>
              </div>
            `).join('') : '<div class="text-[10px] text-slate-500 italic">No emails yet — request a password reset for wiener to inspect the delivered link.</div>'}
          </div>
        ` : '';

        const attackerLogHtml = lab.hasAttackerLog ? `
          <div class="p-2.5 rounded-xl bg-slate-900/80 border border-rose-500/30 space-y-1.5">
            <div class="flex items-center justify-between text-[10px]">
              <span class="font-bold text-rose-300">📡 Attacker Server Log</span>
              <span class="text-slate-400">${attackerLogs.length} hit(s)</span>
            </div>
            ${attackerLogs.length > 0 ? attackerLogs.map(l => `
              <div class="p-2 rounded-lg bg-slate-950 border border-slate-800 space-y-0.5 text-[10px]">
                <div class="text-amber-300 font-bold break-all">[${escapeHtml(l.timestamp)}] ${escapeHtml(l.method)} ${escapeHtml(l.path + (l.query || ''))}</div>
                <div class="text-slate-400">${escapeHtml(l.detail)}</div>
              </div>
            `).join('') : '<div class="text-[10px] text-slate-500 italic">Listening for incoming HTTP requests carrying leaked tokens or cookies...</div>'}
          </div>
        ` : '';

        treeEl.innerHTML = `
          <div class="space-y-2.5 font-mono text-xs">
            <div class="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-2">
              ${modePill}
              ${statusBadge}
            </div>
            ${runnerHtml}
            ${inboxHtml}
            ${attackerLogHtml}
            ${!runnerHtml && !inboxHtml && !attackerLogHtml ? `
              <div class="p-3 rounded-xl bg-slate-900/60 border border-slate-800 space-y-1.5 text-[11px] text-slate-300">
                <div class="flex items-center justify-between"><span class="text-slate-500">Verdict:</span><span class="font-bold text-cyan-300">${escapeHtml(result.filterSummary || 'READY')}</span></div>
                <div class="flex items-center justify-between"><span class="text-slate-500">HTTP Status:</span><span class="font-bold">${escapeHtml(result.statusCode || '200 OK')}</span></div>
                <div class="text-[10px] text-slate-400 pt-1 border-t border-slate-800">Try a Quick Probe chip or edit the request bar above to see telemetry updates.</div>
              </div>
            ` : ''}
          </div>
        `;
    }

    renderVfsTree(activeCanonical, traversalSteps = []) {
        const titleEl = document.getElementById('vfs-tree-title');
        const subtitleEl = document.getElementById('vfs-tree-subtitle');
        if (titleEl) titleEl.textContent = 'Linux Filesystem State';
        if (subtitleEl) subtitleEl.textContent = 'Live Tree';

        const treeEl = document.getElementById('vfs-tree');
        if (!treeEl) return;
        const visitedDirs = new Set(traversalSteps.map(s => s.current));

        treeEl.innerHTML = DEFAULT_VFS_TREE_NODES.map(node => {
            const isSelected = activeCanonical === node.path;
            const isTraversed = visitedDirs.has(node.path) || (node.path === '/' && visitedDirs.has('/'));
            const indent = node.depth * 14;

            let rowStyle = 'text-slate-400 border-transparent';
            let badge = '';

            if (isSelected && node.target) {
                rowStyle = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 font-bold';
                badge = '<span class="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/25 text-emerald-300">EXFILTRATED</span>';
            } else if (isSelected) {
                rowStyle = 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 font-semibold';
                badge = '<span class="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300">RESOLVED</span>';
            } else if (isTraversed) {
                rowStyle = 'text-amber-300/90 border-transparent';
                badge = '<span class="text-[9px] text-amber-400/80">traversed</span>';
            } else if (node.target) {
                rowStyle = 'text-slate-300 border-transparent';
                badge = '<span class="text-[9px] text-rose-400/80">target</span>';
            }

            const icon = node.isDir ? '📁' : (node.target ? '🔑' : '📄');

            return `
        <div style="padding-left: ${indent + 8}px" class="pr-2 py-1 rounded border flex items-center justify-between ${rowStyle}">
          <div class="flex items-center gap-1.5 truncate">
            <span class="text-[11px]">${icon}</span>
            <span class="truncate">${node.label}</span>
          </div>
          ${badge}
        </div>
      `;
        }).join('');
    }

    updateReadinessUI() {
        const lab = this.moduleConfig.labs[this.activeLabIndex];
        const prog = this.stateManager.getLabProgress(lab.id);
        const quizPassed = this.stateManager.isLabQuizPassed(lab);
        const sampledIndices = this.stateManager.ensureLabQuizSample(lab);

        // Header Status Pills
        const pillSb = document.getElementById('status-pill-sandbox');
        const pillQz = document.getElementById('status-pill-quiz');

        if (pillSb) {
            if (prog.sandboxSolved) {
                pillSb.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border bg-emerald-950/40 border-emerald-500/40 text-emerald-300';
                pillSb.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span><span>Sandbox: Solved</span>';
            } else {
                pillSb.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border bg-slate-950 border-slate-800 text-slate-400';
                pillSb.innerHTML = '<span class="w-2 h-2 rounded-full bg-slate-600"></span><span>Sandbox: Pending</span>';
            }
        }

        if (pillQz) {
            const passedCount = sampledIndices.filter(poolIdx => prog.quizAnswers[poolIdx] === lab.quizPool[poolIdx].correctIndex).length;
            if (quizPassed) {
                pillQz.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border bg-emerald-950/40 border-emerald-500/40 text-emerald-300';
                pillQz.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400"></span><span>Quiz: Passed</span>';
            } else {
                pillQz.className = 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border bg-slate-950 border-slate-800 text-slate-400';
                pillQz.innerHTML = `<span class="w-2 h-2 rounded-full bg-slate-600"></span><span>Quiz: ${passedCount}/2</span>`;
            }
        }

        // Checklist Statuses in Stage 4
        const sbDesc = document.getElementById('gate-sandbox-desc');
        if (sbDesc) {
            sbDesc.textContent = this.getSandboxGoal(lab);
        }

        const sbState = document.getElementById('gate-sandbox-state');
        const sbIcon = document.getElementById('gate-sandbox-icon');
        const qzState = document.getElementById('gate-quiz-state');
        const qzIcon = document.getElementById('gate-quiz-icon');

        if (sbState && sbIcon) {
            if (prog.sandboxSolved) {
                sbIcon.className = 'w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400';
                sbState.textContent = 'SOLVED';
                sbState.className = 'text-[10px] font-mono font-bold text-emerald-400';
            } else {
                sbIcon.className = 'w-5 h-5 rounded-full border border-slate-700 flex items-center justify-center text-slate-600';
                sbState.textContent = 'PENDING';
                sbState.className = 'text-[10px] font-mono text-slate-500';
            }
        }

        if (qzState && qzIcon) {
            const passedCount = sampledIndices.filter(poolIdx => prog.quizAnswers[poolIdx] === lab.quizPool[poolIdx].correctIndex).length;
            if (quizPassed) {
                qzIcon.className = 'w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400';
                qzState.textContent = 'PASSED (2/2)';
                qzState.className = 'text-[10px] font-mono font-bold text-emerald-400';
            } else {
                qzIcon.className = 'w-5 h-5 rounded-full border border-slate-700 flex items-center justify-center text-slate-600';
                qzState.textContent = `${passedCount}/2 CORRECT`;
                qzState.className = 'text-[10px] font-mono text-slate-500';
            }
        }

        // Explore Mode Toggle Visuals
        const toggleBtn = document.getElementById('explore-mode-toggle');
        const toggleKnob = document.getElementById('explore-mode-knob');
        if (toggleBtn && toggleKnob) {
            toggleBtn.setAttribute('aria-checked', String(this.stateManager.state.exploreMode));
            if (this.stateManager.state.exploreMode) {
                toggleBtn.className = 'w-9 h-5 rounded-full bg-cyan-600 border border-cyan-400 p-0.5 transition-colors relative';
                toggleKnob.className = 'block w-3.5 h-3.5 rounded-full bg-white transition-transform translate-x-4';
            } else {
                toggleBtn.className = 'w-9 h-5 rounded-full bg-slate-800 border border-slate-700 p-0.5 transition-colors relative';
                toggleKnob.className = 'block w-3.5 h-3.5 rounded-full bg-slate-400 transition-transform translate-x-0';
            }
        }

        // Launch Button State
        const unlocked = this.stateManager.isLabComplete(lab) || this.stateManager.state.exploreMode;
        const launchBtn = document.getElementById('launch-wsa-btn');
        const lockIcon = document.getElementById('launch-lock-icon');
        const btnText = document.getElementById('launch-btn-text');

        if (launchBtn && lockIcon && btnText) {
            launchBtn.href = lab.wsaUrl;
            if (unlocked) {
                launchBtn.className = 'w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 shadow-lg shadow-emerald-500/20 cursor-pointer';
                lockIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />';
                btnText.textContent = this.stateManager.isLabComplete(lab)
                    ? 'Launch Official PortSwigger Lab ↗'
                    : 'Launch Official PortSwigger Lab (Explore Mode) ↗';
            } else {
                launchBtn.className = 'w-full py-3.5 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed';
                lockIcon.innerHTML = '<path stroke-linecap="round" stroke-linejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />';
                btnText.textContent = 'Complete Sandbox & Quiz to Unlock';
            }
        }

        // Update overall module completion & compact header badge
        this.checkModuleCompletion(false);
    }

    toggleExploreMode() {
        this.stateManager.state.exploreMode = !this.stateManager.state.exploreMode;
        this.stateManager.save();
        this.updateReadinessUI();
        if (this.stateManager.state.exploreMode) {
            this.showToast('Explore Mode Enabled', 'All official PortSwigger Academy lab links are now unlocked.', 'cyan');
        }
    }

    handleLaunchClick(event) {
        const lab = this.moduleConfig.labs[this.activeLabIndex];
        const unlocked = this.stateManager.isLabComplete(lab) || this.stateManager.state.exploreMode;
        if (!unlocked) {
            event.preventDefault();
            this.showToast('Launchpad Locked', 'Complete the X-Ray Sandbox exploit and answer the 2 quiz questions first (or enable Explore Mode).', 'amber');
        }
    }

    getLabHints(lab) {
        if (Array.isArray(lab.hints) && lab.hints.length > 0) return lab.hints;
        return lab.hint ? [lab.hint] : [];
    }

    renderHintBox(lab) {
        const hints = this.getLabHints(lab);
        const box = document.getElementById('hint-box');
        const btnText = document.getElementById('hint-toggle-btn')?.querySelector('span');
        const stepsEl = document.getElementById('hint-steps');
        const headerEl = document.getElementById('hint-header-label');
        const nextBtn = document.getElementById('hint-next-btn');

        const visible = Boolean(this.stateManager.state.hintVisible) && this.hintStep > 0;
        if (btnText) {
            if (hints.length > 1) {
                btnText.textContent = visible ? `Hide Hint (${this.hintStep}/${hints.length})` : `💡 Hint (${this.hintStep}/${hints.length})`;
            } else {
                btnText.textContent = visible ? 'Hide Tactical Hint' : '💡 Show Hint';
            }
        }
        if (!box) return;

        if (!visible || hints.length === 0) {
            box.classList.add('hidden');
            return;
        }

        box.classList.remove('hidden');
        if (headerEl) {
            headerEl.textContent = hints.length > 1 ? `💡 HINT STEP ${this.hintStep} OF ${hints.length}` : '💡 TACTICAL HINT';
        }
        if (stepsEl) {
            stepsEl.innerHTML = hints.slice(0, this.hintStep).map((text, i) => `
                <div class="p-2.5 rounded-lg bg-slate-950/60 border border-amber-500/20 flex items-start gap-2">
                    ${hints.length > 1 ? `<span class="font-mono font-bold text-amber-400 shrink-0">${i + 1}.</span>` : ''}
                    <span>${escapeHtml(text)}</span>
                </div>
            `).join('');
        }
        if (nextBtn) {
            if (this.hintStep < hints.length) {
                nextBtn.classList.remove('hidden');
                nextBtn.textContent = `Next hint (${this.hintStep + 1}/${hints.length}) ›`;
            } else {
                nextBtn.classList.add('hidden');
            }
        }
    }

    toggleHint() {
        const lab = this.moduleConfig.labs[this.activeLabIndex];
        const hints = this.getLabHints(lab);
        if (this.stateManager.state.hintVisible) {
            this.stateManager.state.hintVisible = false;
        } else {
            this.stateManager.state.hintVisible = true;
            if (this.hintStep === 0 && hints.length > 0) this.hintStep = 1;
        }
        this.renderHintBox(lab);
    }

    nextHint() {
        const lab = this.moduleConfig.labs[this.activeLabIndex];
        const hints = this.getLabHints(lab);
        if (this.hintStep < hints.length) {
            this.hintStep += 1;
            this.stateManager.state.hintVisible = true;
            this.renderHintBox(lab);
        }
    }

    hideHint() {
        this.stateManager.state.hintVisible = false;
        this.renderHintBox(this.moduleConfig.labs[this.activeLabIndex]);
    }

    toggleFundamentalsDrawer() {
        const body = document.getElementById('fundamentals-body');
        const btn = document.getElementById('fundamentals-toggle-btn');
        if (!body || !btn) return;
        this.stateManager.state.fundamentalsOpen = !this.stateManager.state.fundamentalsOpen;
        if (this.stateManager.state.fundamentalsOpen) {
            body.classList.remove('hidden');
            btn.textContent = 'Collapse Baseline';
        } else {
            body.classList.add('hidden');
            btn.textContent = 'Expand Baseline';
        }
    }

    // ==========================================
    // EXPLOIT PLAYGROUND RENDERER
    // ==========================================
    isArenaUnlocked(index) {
        if (index === 0) return true;
        const prevScenario = this.arenaConfig[index - 1];
        return this.stateManager.getArenaState(prevScenario).solved;
    }

    selectArenaScenario(index) {
        if (!this.isArenaUnlocked(index)) {
            this.showToast('Target Locked', 'Compromise the previous target first to unlock this challenge.', 'amber');
            return;
        }
        this.activeArenaIndex = index;
        this.renderArena();
    }

    getArenaHints(scenario) {
        if (Array.isArray(scenario.hints) && scenario.hints.length > 0) return scenario.hints;
        return scenario.hintText ? [scenario.hintText] : [];
    }

    toggleArenaHint() {
        const scenario = this.arenaConfig[this.activeArenaIndex];
        const st = this.stateManager.getArenaState(scenario);
        const current = st.hintStep ?? (st.hintOpen ? 1 : 0);
        if (st.hintOpen) {
            st.hintOpen = false;
        } else {
            st.hintOpen = true;
            st.hintStep = current > 0 ? current : 1;
        }
        this.renderArena();
    }

    nextArenaHint() {
        const scenario = this.arenaConfig[this.activeArenaIndex];
        const st = this.stateManager.getArenaState(scenario);
        const hints = this.getArenaHints(scenario);
        const current = st.hintStep ?? (st.hintOpen ? 1 : 0);
        if (current < hints.length) {
            st.hintStep = current + 1;
            st.hintOpen = true;
            this.renderArena();
        }
    }

    submitArenaPayload() {
        const scenario = this.arenaConfig[this.activeArenaIndex];
        const st = this.stateManager.getArenaState(scenario);
        const inputEl = document.getElementById('arena-payload-input');
        if (!inputEl) return;
        const rawInput = inputEl.value;

        st.attempts += 1;
        st.lastInput = rawInput;

        const evalResult = scenario.evaluate(rawInput);
        st.lastFeedback = evalResult.feedback || null;
        st.lastCanonical = evalResult.canonical || null;

        if (evalResult.blocked) {
            st.lastStatus = evalResult.statusCode || '403 Forbidden';
            st.lastOutput = `HTTP/1.1 ${st.lastStatus}\nServer: ${scenario.domain}\n\n${evalResult.reason || evalResult.output || 'Blocked by input filter.'}`;
        } else {
            const canon = evalResult.canonical;
            const isSolved = canon === scenario.targetFile ||
                (scenario.fs && scenario.fs[canon] === scenario.targetFile) ||
                (evalResult.output && evalResult.output.includes(scenario.targetFile));

            if (evalResult.output) {
                st.lastStatus = evalResult.statusCode || '200 OK';
                st.lastOutput = evalResult.output;
            } else if (scenario.fs && scenario.fs[canon]) {
                st.lastStatus = '200 OK';
                st.lastOutput = `HTTP/1.1 200 OK\nServer: ${scenario.domain}\nX-Canonical-Path: ${canon}\n\n${scenario.fs[canon]}`;
            } else if (scenario.fs) {
                st.lastStatus = '404 Not Found';
                st.lastOutput = `HTTP/1.1 404 Not Found\nServer: ${scenario.domain}\nX-Canonical-Path: ${canon}\n\nError: No file found at '${canon}'.`;
            } else {
                st.lastStatus = '200 OK';
                st.lastOutput = `HTTP/1.1 200 OK\nServer: ${scenario.domain}\n\n${canon}`;
            }

            if (isSolved && !st.solved) {
                st.solved = true;
                this.showToast(`Target Compromised: ${scenario.name}`, 'Target flag exfiltrated! Next target unlocked.', 'emerald');
            }
        }

        this.stateManager.save();
        this.renderArena();
        this.renderSidebar();
    }

    renderArena() {
        const tabsEl = document.getElementById('arena-tabs');
        const workspaceEl = document.getElementById('arena-workspace');
        const badgeEl = document.getElementById('arena-progress-badge');
        if (!tabsEl || !workspaceEl) return;

        tabsEl.className = `grid gap-3 grid-cols-1 ${this.arenaConfig.length >= 5 ? 'sm:grid-cols-2 lg:grid-cols-5' : this.arenaConfig.length === 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`;

        const solvedTotal = this.arenaConfig.filter(s => this.stateManager.getArenaState(s).solved).length;
        if (badgeEl) {
            badgeEl.textContent = `${solvedTotal} / ${this.arenaConfig.length} Targets Solved`;
        }

        tabsEl.innerHTML = this.arenaConfig.map((sc, idx) => {
            const unlocked = this.isArenaUnlocked(idx);
            const st = this.stateManager.getArenaState(sc);
            const isActive = idx === this.activeArenaIndex;

            let cardStyle = 'bg-slate-950/60 border-slate-800/70 opacity-60 cursor-not-allowed';
            if (unlocked && isActive) {
                cardStyle = 'bg-slate-950 border-rose-500/70 shadow-lg shadow-rose-500/10 cursor-pointer';
            } else if (unlocked) {
                cardStyle = 'bg-slate-950/90 hover:bg-slate-950 border-slate-800 cursor-pointer';
            }

            return `
        <button type="button" data-arena-idx="${idx}" class="arena-tab-btn text-left p-3.5 rounded-xl border transition-all ${cardStyle}">
          <div class="flex items-center justify-between mb-1">
            <span class="font-mono text-[10px] font-bold ${isActive ? 'text-rose-400' : 'text-slate-500'}">${sc.stage}</span>
            ${st.solved
                    ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-300">SOLVED</span>'
                    : unlocked
                        ? '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono bg-cyan-500/15 text-cyan-300">ACTIVE</span>'
                        : '<span class="px-1.5 py-0.5 rounded text-[9px] font-mono bg-slate-800 text-slate-500">LOCKED</span>'}
          </div>
          <div class="text-xs font-bold text-slate-100">${escapeHtml(sc.name)}</div>
          <div class="text-[11px] font-mono text-slate-500 truncate mt-0.5">${escapeHtml(sc.domain)}</div>
        </button>
      `;
        }).join('');

        tabsEl.querySelectorAll('.arena-tab-btn').forEach(btn => {
            btn.onclick = () => {
                const idx = parseInt(btn.getAttribute('data-arena-idx'), 10);
                this.selectArenaScenario(idx);
            };
        });

        const activeSc = this.arenaConfig[this.activeArenaIndex];
        const activeSt = this.stateManager.getArenaState(activeSc);
        const hints = this.getArenaHints(activeSc);
        const hintStep = activeSt.hintStep ?? (activeSt.hintOpen ? 1 : 0);
        const showHints = Boolean(activeSt.hintOpen) && hintStep > 0 && hints.length > 0;

        const statusBadgeClass = activeSt.lastStatus.startsWith('200')
            ? 'bg-emerald-500/20 text-emerald-300'
            : activeSt.lastStatus.startsWith('403')
                ? 'bg-rose-500/20 text-rose-300'
                : activeSt.lastStatus.startsWith('404')
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'bg-slate-800 text-slate-300';

        const isCurrentHit = activeSt.lastStatus.startsWith('200') && (
            activeSt.lastCanonical === activeSc.targetFile ||
            (activeSc.fs && activeSc.fs[activeSt.lastCanonical] === activeSc.targetFile) ||
            (activeSt.lastOutput && activeSt.lastOutput.includes(activeSc.targetFile))
        );
        const feedbackMood = isCurrentHit ? 'solved' : activeSt.lastStatus.startsWith('403') ? 'blocked' : 'probe';
        const feedbackBorder = {
            solved: 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200',
            blocked: 'bg-rose-950/40 border-rose-500/40 text-rose-200',
            probe: 'bg-cyan-950/40 border-cyan-500/40 text-cyan-100'
        }[feedbackMood];
        const feedbackMsg = activeSt.lastFeedback || (
            isCurrentHit ? 'Target compromised! Move on to the next target.'
            : activeSt.lastStatus.startsWith('403') ? 'Blocked by the target filter. Check the mission note or step through a hint.'
            : activeSt.lastStatus.startsWith('404') ? `No file at ${activeSt.lastCanonical || 'that path'}. Adjust your path and try again.`
            : 'Request succeeded, though it did not return the target yet. Inspect the response below.'
        );

        workspaceEl.innerHTML = `
      <!-- Simulated Browser Chrome Top Bar -->
      <div class="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <span class="w-2.5 h-2.5 rounded-full bg-rose-500/80"></span>
          <span class="w-2.5 h-2.5 rounded-full bg-amber-500/80"></span>
          <span class="w-2.5 h-2.5 rounded-full bg-emerald-500/80"></span>
          <span class="ml-2 px-2.5 py-0.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-slate-300">
            https://${escapeHtml(activeSc.domain)}
          </span>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-[11px] font-mono text-slate-400">Attempts: <strong class="text-slate-200">${activeSt.attempts}</strong></span>
          <button id="arena-hint-btn" type="button" class="px-2.5 py-1 rounded text-[11px] font-mono bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 transition-colors">
            ${hints.length > 1 ? (showHints ? `Hide Hint (${hintStep}/${hints.length})` : `💡 Hint (${hintStep}/${hints.length})`) : (showHints ? 'Hide Hint' : 'Show Hint')}
          </button>
        </div>
      </div>

      <div class="p-5 sm:p-6 space-y-5">
        <!-- Mission Brief & Target Scope Box -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div class="lg:col-span-8 p-4 rounded-xl bg-slate-900/80 border border-slate-800">
            <div class="text-[10px] font-mono uppercase tracking-wider text-rose-400 font-bold mb-1">Target Mission</div>
            <p class="text-xs sm:text-sm text-slate-300 leading-relaxed">${escapeHtml(activeSc.missionText)}</p>
          </div>
          <div class="lg:col-span-4 p-4 rounded-xl bg-slate-900/80 border border-slate-800 font-mono text-[11px] space-y-1.5">
            <div><span class="text-slate-500">Base Folder:</span> <span class="text-amber-300 break-all">${escapeHtml(activeSc.baseDir)}</span></div>
            <div><span class="text-slate-500">Target Objective:</span> <span class="text-emerald-400 break-all">${escapeHtml(activeSc.targetFile)}</span></div>
          </div>
        </div>

        ${showHints ? `
          <div class="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200/90 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono font-bold text-amber-400">${hints.length > 1 ? `💡 HINT STEP ${hintStep} OF ${hints.length}` : '💡 HINT'}</span>
              ${hintStep < hints.length ? `<button id="arena-hint-next-btn" type="button" class="px-2.5 py-1 rounded text-[11px] font-mono font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 transition-colors">Next hint (${hintStep + 1}/${hints.length}) ›</button>` : ''}
            </div>
            <div class="space-y-1.5">
              ${hints.slice(0, hintStep).map((h, i) => `
                <div class="p-2 rounded-lg bg-slate-950/60 border border-amber-500/20 flex items-start gap-2">
                  ${hints.length > 1 ? `<span class="font-mono font-bold text-amber-400 shrink-0">${i + 1}.</span>` : ''}
                  <span>${escapeHtml(h)}</span>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Free-Input Payload Bar (Zero Preset Buttons) -->
        <div class="space-y-1.5">
          <div class="text-[11px] font-mono text-slate-400 flex items-center justify-between">
            <span>Craft & Send Raw Request Parameter:</span>
            <span class="text-slate-500">Press Enter or click Fire Request</span>
          </div>
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div class="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-3 py-2.5 flex-1 focus-within:border-rose-500 transition-colors">
              <span class="text-xs font-mono font-bold text-rose-400 mr-2 select-none">${activeSc.method}</span>
              <span class="text-xs font-mono text-slate-400 select-none">${escapeHtml(activeSc.endpointPrefix)}</span>
              <input
                id="arena-payload-input"
                type="text"
                value="${escapeHtml(activeSt.lastInput || activeSc.defaultInput || '')}"
                autocomplete="off"
                spellcheck="false"
                placeholder="Type your raw payload..."
                class="bg-transparent border-none outline-none text-xs sm:text-sm font-mono text-white flex-1 min-w-0 ml-0.5"
              />
            </div>
            <button id="arena-submit-btn" type="button" class="px-6 py-2.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-xs sm:text-sm transition-colors shrink-0">
              Fire Request
            </button>
          </div>
        </div>

        ${activeSt.attempts > 0 ? `
          <div class="flex items-center gap-3 p-3 rounded-xl border ${feedbackBorder}" aria-live="polite">
            <div class="shrink-0" aria-hidden="true">${renderCompanionSvg({ mood: feedbackMood, width: 42, height: 46 })}</div>
            <p class="text-xs sm:text-sm leading-relaxed">${escapeHtml(feedbackMsg)}</p>
          </div>
        ` : ''}

        <!-- Simulated Server Response -->
        <div class="rounded-xl bg-slate-900/90 border border-slate-800 overflow-hidden">
          <div class="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between">
            <span class="text-[11px] font-mono text-slate-400">Target HTTP Response</span>
            <span class="px-2 py-0.5 rounded font-mono text-[11px] font-bold ${statusBadgeClass}">${escapeHtml(activeSt.lastStatus)}</span>
          </div>
          <pre class="p-4 font-mono text-xs text-slate-200 whitespace-pre-wrap overflow-x-auto max-h-[220px] overflow-y-auto">${escapeHtml(activeSt.lastOutput)}</pre>
        </div>
      </div>
    `;

        const hintBtn = document.getElementById('arena-hint-btn');
        if (hintBtn) hintBtn.onclick = () => this.toggleArenaHint();

        const nextHintBtn = document.getElementById('arena-hint-next-btn');
        if (nextHintBtn) nextHintBtn.onclick = () => this.nextArenaHint();

        const submitBtn = document.getElementById('arena-submit-btn');
        if (submitBtn) submitBtn.onclick = () => this.submitArenaPayload();

        const arenaInput = document.getElementById('arena-payload-input');
        if (arenaInput) {
            arenaInput.onkeydown = (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.submitArenaPayload();
                }
            };
        }
    }

    resetAllProgress() {
        this.stateManager.resetAllProgress(this.moduleConfig.labs);
        this.selectLab(this.activeLabIndex);
        this.renderArena();
        this.showToast('Progress Reset', 'All sandbox, quiz, and Exploit Playground progress cleared.', 'cyan');
    }

    // ==========================================
    // BACKUP & RESTORE UTILITIES
    // ==========================================
    exportBackup() {
        const jsonStr = this.stateManager.exportStateJSON();
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `psa-companion-${this.moduleConfig.moduleMetadata.slug}-backup.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showToast('Backup Exported', 'Progress downloaded as JSON file.', 'emerald');
    }

    importBackup(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const res = this.stateManager.importStateJSON(e.target.result, this.moduleConfig.labs);
            if (res.success) {
                this.selectLab(this.activeLabIndex);
                this.renderArena();
                this.showToast('Backup Restored', 'Progress loaded successfully from file.', 'emerald');
            } else {
                this.showToast('Import Failed', res.error, 'rose');
            }
        };
        reader.readAsText(file);
    }

    // ==========================================
    // TOAST NOTIFICATIONS
    // ==========================================
    showToast(title, msg, type = 'emerald') {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const colors = type === 'emerald'
            ? 'border-emerald-500/50 bg-slate-900 text-emerald-300'
            : type === 'amber'
                ? 'border-amber-500/50 bg-slate-900 text-amber-300'
                : type === 'rose'
                    ? 'border-rose-500/50 bg-slate-900 text-rose-300'
                    : 'border-cyan-500/50 bg-slate-900 text-cyan-300';

        const toast = document.createElement('div');
        toast.className = `p-3.5 rounded-xl border shadow-2xl transition-all duration-300 transform translate-y-2 opacity-0 flex items-start gap-3 pointer-events-auto ${colors}`;
        toast.innerHTML = `
      <div class="mt-0.5 text-base">
        ${type === 'emerald' ? '✓' : type === 'rose' ? '✕' : type === 'amber' ? '⚠' : 'ℹ'}
      </div>
      <div class="flex-1">
        <div class="text-xs font-bold text-white">${escapeHtml(title)}</div>
        <div class="text-[11px] text-slate-300 mt-0.5 leading-snug">${escapeHtml(msg)}</div>
      </div>
    `;

        // One message at a time, so pop-ups never pile up over the page.
        container.replaceChildren(toast);
        requestAnimationFrame(() => {
            toast.classList.remove('translate-y-2', 'opacity-0');
        });

        setTimeout(() => {
            toast.classList.add('opacity-0', 'translate-y-2');
            setTimeout(() => toast.remove(), 300);
        }, 4200);
    }

    // ==========================================
    // INTERACTIVE COMPANION & NARRATIVE STORY ARC
    // ==========================================
    renderCompanionStory(lab, mood = 'briefing', customMessage = null) {
        const host = document.getElementById('companion-mascot-host');
        if (host) {
            host.innerHTML = renderCompanionSvg({ mood, width: 110, height: 120 });
        }

        const chapterBadge = document.getElementById('story-chapter-badge');
        if (chapterBadge) {
            chapterBadge.textContent = lab.storyChapter ? lab.storyChapter.split(':')[0].toUpperCase() : `CHAPTER ${lab.number}`;
        }

        const storyTitle = document.getElementById('story-title');
        if (storyTitle) {
            storyTitle.textContent = lab.storyTitle || `Lab ${lab.number} Story Arc`;
        }

        const storyBridgeText = document.getElementById('story-bridge-text');
        if (storyBridgeText) {
            storyBridgeText.textContent = lab.storyBridge || lab.vulnerabilitySummary || (lab.bullets && lab.bullets[0]?.replace(/<[^>]+>/g, '')) || '';
        }

        const connectionBadge = document.getElementById('story-connection-badge');
        if (connectionBadge) {
            connectionBadge.textContent = this.activeLabIndex === 0
                ? 'Origin Story · Initial Exposure'
                : `Continues from Lab ${String(this.activeLabIndex).padStart(2, '0')} Breach →`;
        }

        const objectiveEl = document.getElementById('lab-objective-text');
        if (objectiveEl) {
            objectiveEl.textContent = lab.objective || this.moduleConfig.moduleMetadata.commonMission?.description?.replace(/<[^>]+>/g, '') || `Bypass ${lab.filterBadge || 'the security boundary'} to solve ${lab.title}.`;
        }

        const defenderNote = document.getElementById('story-defender-note');
        if (defenderNote) {
            defenderNote.textContent = lab.defenderReaction || `Dev Log (${lab.filterBadge || 'Patch'}): "We added checks for ${lab.title}—nobody should bypass this now!"`;
        }

        const speechBubble = document.getElementById('companion-speech-bubble');
        const statusBadge = document.getElementById('companion-status-badge');

        const dialogue = lab.companionDialogue || {
            briefing: `Mission: ${lab.objective || lab.hint || lab.title}`,
            solved: `Target breached on Lab ${lab.number}! Complete the 2 quiz questions to lock in your readiness.`,
            blocked: `Defense blocked that attempt (${lab.filterBadge || 'Filter'}). Hint: ${lab.hint || 'Inspect the backend snippet and try another probe.'}`
        };

        if (speechBubble) {
            if (mood === 'solved') {
                speechBubble.textContent = customMessage || dialogue.solved;
                if (statusBadge) {
                    statusBadge.textContent = 'BYTE // TARGET BREACHED!';
                    statusBadge.className = 'text-emerald-400 font-bold';
                }
            } else if (mood === 'blocked') {
                speechBubble.textContent = customMessage || dialogue.blocked;
                if (statusBadge) {
                    statusBadge.textContent = 'BYTE // DEFENSE DETECTED';
                    statusBadge.className = 'text-rose-400 font-bold';
                }
            } else if (mood === 'probe') {
                speechBubble.textContent = customMessage || dialogue.briefing;
                if (statusBadge) {
                    statusBadge.textContent = 'BYTE // PROBE RESULT';
                    statusBadge.className = 'text-cyan-300';
                }
            } else {
                speechBubble.textContent = customMessage || dialogue.briefing;
                if (statusBadge) {
                    statusBadge.textContent = `BYTE // LAB ${lab.number} BRIEFING`;
                    statusBadge.className = 'text-cyan-300';
                }
            }
        }
    }

    // ==========================================
    // MODULE COMPLETION & CELEBRATION
    // ==========================================
    checkModuleCompletion(showCelebrationIfDone = true) {
        if (!this.moduleConfig || !Array.isArray(this.moduleConfig.labs)) return false;

        const totalLabs = this.moduleConfig.labs.length;
        const completedCount = this.moduleConfig.labs.filter(l => this.stateManager.isLabComplete(l)).length;

        // Update Compact Progress Badge in Header
        const progressLabel = document.getElementById('compact-progress-label');
        const progressDot = document.getElementById('compact-progress-dot');
        const progressContainer = document.getElementById('compact-progress-container');

        if (progressLabel) {
            progressLabel.textContent = `${completedCount}/${totalLabs}`;
        }

        if (completedCount === totalLabs && totalLabs > 0) {
            if (progressDot) {
                progressDot.className = 'w-2 h-2 rounded-full bg-emerald-400 animate-pulse';
            }
            if (progressLabel) {
                progressLabel.className = 'text-emerald-400 font-bold';
            }
            if (progressContainer) {
                progressContainer.title = 'Module Mastery 100%! Click to view Victory Celebration 🏆';
            }
            if (showCelebrationIfDone) {
                this.showModuleCelebration();
            }
            return true;
        } else {
            if (progressDot) {
                progressDot.className = completedCount > 0 ? 'w-2 h-2 rounded-full bg-cyan-400' : 'w-2 h-2 rounded-full bg-slate-600';
            }
            if (progressLabel) {
                progressLabel.className = completedCount > 0 ? 'text-cyan-300 font-semibold' : 'text-slate-400 font-normal';
            }
            return false;
        }
    }

    showModuleCelebration() {
        const modal = document.getElementById('module-celebration-modal');
        const canvas = document.getElementById('celebration-confetti-canvas');
        const mascotHost = document.getElementById('celebration-mascot-host');

        if (!modal) return;

        const meta = this.moduleConfig.moduleMetadata || {};
        const labs = this.moduleConfig.labs || [];
        const totalLabs = labs.length || meta.labCount || 0;
        const slug = meta.slug || 'path-traversal';

        const defaultSummaries = {
            'command-injection': 'You have systematically mastered every shell breakout—from visible command chaining and blind timing delays to web-root redirection and DNS out-of-band data exfiltration!',
            'path-traversal': 'You have systematically outsmarted every defensive countermeasure—from naive blocklists and non-recursive shredders to double-decoding and null-byte terminators!'
        };
        const defaultStatLabels = {
            'command-injection': 'Vectors Mastered',
            'path-traversal': 'Filter Bypassed'
        };
        const defaultWsaUrls = {
            'command-injection': 'https://portswigger.net/web-security/os-command-injection',
            'path-traversal': 'https://portswigger.net/web-security/file-path-traversal'
        };

        const badgeEl = document.getElementById('celebration-badge-text');
        const summaryEl = document.getElementById('celebration-summary-text');
        const countEl = document.getElementById('celebration-stat-count');
        const sublabelEl = document.getElementById('celebration-stat-sublabel');
        const wsaBtn = document.getElementById('celebration-launch-wsa-btn');

        if (badgeEl) {
            badgeEl.textContent = `ALL ${totalLabs} LABS MASTERED`;
        }
        if (summaryEl) {
            summaryEl.textContent = meta.celebrationSummary || defaultSummaries[slug] || defaultSummaries['path-traversal'];
        }
        if (countEl) {
            countEl.textContent = `${totalLabs} / ${totalLabs}`;
        }
        if (sublabelEl) {
            sublabelEl.textContent = meta.celebrationStatLabel || defaultStatLabels[slug] || 'Vectors Mastered';
        }
        if (wsaBtn) {
            wsaBtn.href = meta.wsaTopicUrl || defaultWsaUrls[slug] || defaultWsaUrls['path-traversal'];
        }

        modal.classList.remove('hidden');

        if (mascotHost) {
            mascotHost.innerHTML = renderCompanionSvg({ mood: 'solved', width: 130, height: 140, showCrown: true });
        }

        if (canvas) {
            launchCelebrationConfetti(canvas);
        }
    }

    closeModuleCelebration() {
        const modal = document.getElementById('module-celebration-modal');
        if (modal) {
            modal.classList.add('hidden');
        }
        stopCelebrationConfetti();
    }
}
