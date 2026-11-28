/**
 * AccessControlMotionGraphic
 * Interactive 4-stage SVG + CSS/JS Access Control Theater demonstrating:
 * 1. Normal Check (Server Session Vault + Ownership Ledger verification)
 * 2. Vertical Escalation (Client-trusted role claim unlocks Admin Penthouse)
 * 3. Horizontal IDOR (Missing ownership check exposes neighbor's Room 205)
 */
export class AccessControlMotionGraphic {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
        this.mode = this._normalizeMode(options.initialMode || 'normal');
        this.autoplay = options.autoplay !== false;
        this.currentStep = 0; // 0: Request Sent, 1: Server Vault, 2: Lock Check, 3: Door Result
        this.isPlaying = false;
        this._timer = null;
        this._isRendered = false;
        this._uid = `ac2-${Math.random().toString(36).slice(2, 7)}`;
    }

    _normalizeMode(mode) {
        if (mode === 'vertical') return 'vertical';
        if (mode === 'horizontal') return 'horizontal';
        return 'normal';
    }

    _prefersReducedMotion() {
        return typeof window !== 'undefined'
            && typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    _clearTimer() {
        if (this._timer !== null) {
            clearTimeout(this._timer);
            this._timer = null;
        }
    }

    setContainer(container) {
        this._clearTimer();
        this.container = typeof container === 'string' ? document.getElementById(container) : container;
    }

    destroy() {
        this._clearTimer();
        this.isPlaying = false;
        this._isRendered = false;
    }

    _getModeMeta(mode) {
        if (mode === 'vertical') {
            return {
                badgeTitle: 'VERTICAL ESCALATION: CLIMBING TO ADMIN POWERS',
                badgeDotClass: 'bg-rose-400',
                badgeTextClass: 'text-rose-300',
                accentHex: '#f43f5e',
                accentSoftHex: '#fb7185',
                packetLabel: 'role=admin',
                packetStroke: '#f43f5e',
                packetFill: '#3b0717',
                packetText: '#fda4af',
                requestPath: 'POST /admin/delete',
                requestSub: 'Target: carlos',
                claimText: 'role=admin (FORGED)',
                claimBg: '#4c0519',
                claimStroke: '#f43f5e',
                claimColor: '#fda4af',
                stepTitles: [
                    '1. Request Sent',
                    '2. Server Vault',
                    '3. Lock Check',
                    '4. Door Result'
                ],
                narrations: [
                    'Step 1: Wiener is a regular guest, but edits the request sticker on the wire to claim "role=admin".',
                    'Step 2: Mistake! The server skips its own Session Vault (which knows Wiener is a Standard User) and trusts the sticker.',
                    'Step 3: Believing the forged "role=admin" claim, the Admin Penthouse deadbolt unlocks without checking Wiener\'s real role.',
                    'Step 4: Vertical Escalation! A standard user walks straight into the Admin Penthouse and deletes Carlos\'s account.'
                ]
            };
        }

        if (mode === 'horizontal') {
            return {
                badgeTitle: 'HORIZONTAL IDOR: PEEKING INTO CARLOS\'S ROOM',
                badgeDotClass: 'bg-amber-400',
                badgeTextClass: 'text-amber-300',
                accentHex: '#f59e0b',
                accentSoftHex: '#fbbf24',
                packetLabel: 'id=205',
                packetStroke: '#f59e0b',
                packetFill: '#291404',
                packetText: '#fde68a',
                requestPath: 'GET /my-account?id=205',
                requestSub: 'Target: Room 205',
                claimText: 'id=205 (CARLOS\'S ROOM)',
                claimBg: '#451a03',
                claimStroke: '#f59e0b',
                claimColor: '#fde68a',
                stepTitles: [
                    '1. Request Sent',
                    '2. Server Vault',
                    '3. Lock Check',
                    '4. Door Result'
                ],
                narrations: [
                    'Step 1: Staying a regular user, Wiener changes the room number in his request from id=204 to neighbor Carlos\'s id=205.',
                    'Step 2: The server checks its Session Vault and confirms Wiener is a valid logged-in Standard User.',
                    'Step 3: Mistake! Room 205 has no Ownership Check to verify whether Wiener actually owns id=205.',
                    'Step 4: Horizontal IDOR! Room 205 slides open and Carlos\'s private account data is exposed to Wiener.'
                ]
            };
        }

        return {
            badgeTitle: 'NORMAL CHECK: SERVER VERIFIES VAULT & OWNER',
            badgeDotClass: 'bg-emerald-400',
            badgeTextClass: 'text-emerald-300',
            accentHex: '#10b981',
            accentSoftHex: '#34d399',
            packetLabel: 'id=204 ✓',
            packetStroke: '#10b981',
            packetFill: '#052e16',
            packetText: '#6ee7b7',
            requestPath: 'GET /my-account?id=204',
            requestSub: 'Target: Room 204',
            claimText: 'role=user, id=204',
            claimBg: '#064e3b',
            claimStroke: '#10b981',
            claimColor: '#6ee7b7',
            stepTitles: [
                '1. Request Sent',
                '2. Server Vault',
                '3. Lock Check',
                '4. Door Result'
            ],
            narrations: [
                'Step 1: Wiener sends a normal request for Room 204 along with his opaque session ticket (sid=abc99).',
                'Step 2: The server ignores browser labels and checks its private Session Vault: sid=abc99 belongs to Wiener (Standard User).',
                'Step 3: Lock Check confirms Room 204 belongs to Wiener (MATCH ✓), while keeping Admin Penthouse and Room 205 locked.',
                'Step 4: Room 204 slides open! Wiener views his own account safely (200 OK), and every other door stays locked.'
            ]
        };
    }

    render() {
        if (!this.container) {
            this.container = document.getElementById(this.containerId);
        }
        if (!this.container) return;

        this._clearTimer();

        const mode = this._normalizeMode(this.mode);
        this.mode = mode;
        const meta = this._getModeMeta(mode);
        const isNormal = mode === 'normal';
        const isVertical = mode === 'vertical';
        const isHorizontal = mode === 'horizontal';
        const reducedMotion = this._prefersReducedMotion();

        if (reducedMotion) {
            this.currentStep = 3;
            this.isPlaying = false;
        }

        const uid = this._uid;
        const stepLabels = meta.stepTitles;

        this.container.innerHTML = `
      <style>
        .${uid}-root .ac2-anim {
          transition: transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease, stroke 0.35s ease, fill 0.35s ease;
        }
        .${uid}-root .ac2-door {
          transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s ease;
        }
        .${uid}-root .ac2-focus:focus-visible {
          outline: 2px solid #22d3ee;
          outline-offset: 2px;
        }
        @keyframes ${uid}-dash {
          to { stroke-dashoffset: -20; }
        }
        .${uid}-root .ac2-flow {
          stroke-dasharray: 5 5;
          animation: ${uid}-dash 0.85s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .${uid}-root .ac2-anim,
          .${uid}-root .ac2-door {
            transition: none !important;
          }
          .${uid}-root .ac2-flow {
            animation: none !important;
          }
        }
      </style>

      <div class="${uid}-root">
        <!-- Header & Mode Switcher -->
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <div class="flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full ${meta.badgeDotClass}"></span>
            <span class="text-xs font-mono font-bold ${meta.badgeTextClass}">
              ${meta.badgeTitle}
            </span>
          </div>
          <div class="inline-flex flex-wrap rounded-lg bg-slate-900 p-0.5 border border-slate-800" role="group" aria-label="Access control scenario switcher">
            <button type="button" data-mode="normal" aria-pressed="${isNormal}" class="ac2-focus px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isNormal ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40' : 'text-slate-400 hover:text-slate-200'}">
              Normal Check
            </button>
            <button type="button" data-mode="vertical" aria-pressed="${isVertical}" class="ac2-focus px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isVertical ? 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40' : 'text-slate-400 hover:text-slate-200'}">
              Vertical Escalation
            </button>
            <button type="button" data-mode="horizontal" aria-pressed="${isHorizontal}" class="ac2-focus px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isHorizontal ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40' : 'text-slate-400 hover:text-slate-200'}">
              Horizontal IDOR
            </button>
          </div>
        </div>

        <!-- Interactive 4-Step Playback Toolbar -->
        <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5 px-2.5 py-2 rounded-lg bg-slate-900/90 border border-slate-800/90">
          <div class="flex items-center gap-1.5" role="group" aria-label="Theater playback controls">
            <button type="button" id="${uid}-play-btn" data-action="toggle-play" aria-pressed="${this.isPlaying}" class="ac2-focus inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/25 transition-colors">
              ${this.isPlaying ? '⏸ Pause' : '▶ Play'}
            </button>
            <button type="button" id="${uid}-replay-btn" data-action="replay" class="ac2-focus inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono text-slate-300 bg-slate-800/80 border border-slate-700 hover:text-white hover:border-slate-600 transition-colors" aria-label="Replay animation from step 1">
              ↺ Replay
            </button>
          </div>
          <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Theater step selector">
            ${stepLabels.map((label, idx) => `
              <button type="button" data-step="${idx}" aria-pressed="${this.currentStep === idx}" class="ac2-step-btn ac2-focus px-2 py-1 rounded-md text-[10.5px] font-mono border transition-colors text-slate-400 border-slate-800 bg-slate-950/70 hover:text-slate-200">
                ${label}
              </button>
            `).join('')}
          </div>
        </div>

        <!-- SVG Access Control Theater Stage -->
        <div class="relative rounded-xl bg-slate-950/95 border border-slate-800 p-2.5 sm:p-3 overflow-hidden">
          <svg viewBox="0 0 760 320" class="w-full h-auto select-none font-mono" role="img" aria-label="Interactive 4-step Access Control Theater showing request flow from guest keycard through server session vault to target doors">
            <defs>
              <pattern id="${uid}-grid" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#1e293b" opacity="0.65" />
              </pattern>
              <marker id="${uid}-arr-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#38bdf8" />
              </marker>
              <marker id="${uid}-arr-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
              </marker>
              <marker id="${uid}-arr-rose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
              </marker>
              <marker id="${uid}-arr-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
              </marker>
              <marker id="${uid}-arr-slate" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
              </marker>
              <clipPath id="${uid}-clip-admin">
                <rect x="0" y="0" width="246" height="108" rx="9" />
              </clipPath>
              <clipPath id="${uid}-clip-room">
                <rect x="0" y="0" width="246" height="74" rx="8" />
              </clipPath>
            </defs>

            <!-- Backdrop -->
            <rect width="760" height="320" fill="#020617" />
            <rect width="760" height="320" fill="url(#${uid}-grid)" />

            <!-- ============================================================ -->
            <!-- ZONE 1: GUEST & KEYCARD PANEL (x: 14..182, y: 18..302)       -->
            <!-- ============================================================ -->
            <g transform="translate(14, 18)">
              <rect x="0" y="0" width="168" height="284" rx="10" fill="#0b1120" stroke="#38bdf8" stroke-width="1.5" />
              <text x="12" y="20" fill="#38bdf8" font-size="8.5" font-weight="bold">1. GUEST &amp; KEYCARD</text>

              <!-- Guest Avatar + Real Keycard #204 -->
              <rect x="10" y="30" width="148" height="92" rx="7" fill="#0f172a" stroke="#1e293b" />
              <circle cx="38" cy="58" r="14" fill="#1e293b" stroke="#38bdf8" stroke-width="1.4" />
              <circle cx="38" cy="53" r="5" fill="#38bdf8" />
              <path d="M 29 67 C 29 61, 47 61, 47 67" stroke="#38bdf8" stroke-width="1.4" fill="none" />

              <text x="62" y="54" fill="#f8fafc" font-size="10" font-weight="bold">Wiener</text>
              <text x="62" y="68" fill="#94a3b8" font-size="7.8">Standard User</text>

              <!-- Hotel Keycard #204 Chip -->
              <rect x="18" y="82" width="132" height="32" rx="5" fill="#052e16" fill-opacity="0.7" stroke="#10b981" stroke-width="1.1" />
              <rect x="25" y="90" width="14" height="10" rx="2" fill="#34d399" fill-opacity="0.3" stroke="#34d399" />
              <text x="46" y="96" fill="#6ee7b7" font-size="8" font-weight="bold">Keycard #204</text>
              <text x="46" y="108" fill="#34d399" font-size="7.2">Cookie: sid=abc99</text>

              <!-- Outgoing HTTP Request Box -->
              <rect x="10" y="134" width="148" height="138" rx="7" fill="#020617" stroke="${meta.accentHex}" stroke-width="1.2" />
              <text x="18" y="152" fill="#94a3b8" font-size="7.8" font-weight="bold">OUTGOING REQUEST</text>
              <text x="18" y="170" fill="#e2e8f0" font-size="8" font-weight="bold">${meta.requestPath}</text>
              <text x="18" y="184" fill="#64748b" font-size="7.5">${meta.requestSub}</text>
              <line x1="18" y1="194" x2="150" y2="194" stroke="#1e293b" />
              <text x="18" y="210" fill="#94a3b8" font-size="7.5">Browser Claim Sticker:</text>

              <g id="${uid}-claim-box" class="ac2-anim" transform="translate(16, 218)">
                <rect x="0" y="0" width="136" height="42" rx="5" fill="${meta.claimBg}" stroke="${meta.claimStroke}" stroke-width="1.2" />
                <text x="68" y="18" text-anchor="middle" fill="${meta.claimColor}" font-size="8.2" font-weight="bold">${meta.claimText}</text>
                <text x="68" y="33" text-anchor="middle" fill="#cbd5e1" font-size="7">
                  ${isNormal ? 'Matches Keycard #204' : isVertical ? 'Tampered on the wire!' : 'Changed 204 → 205!'}
                </text>
              </g>
            </g>

            <!-- Ingress Wire (Zone 1 -> Zone 2) -->
            <line id="${uid}-ingress-wire" x1="182" y1="72" x2="220" y2="72" stroke="#38bdf8" stroke-width="2" class="ac2-flow" marker-end="url(#${uid}-arr-cyan)" />

            <!-- ============================================================ -->
            <!-- ZONE 2: SERVER SECURITY GUARD & SESSION VAULT (x: 224..448)  -->
            <!-- ============================================================ -->
            <g transform="translate(224, 18)">
              <rect x="0" y="0" width="224" height="284" rx="10" fill="#0b1120" stroke="#334155" stroke-width="1.5" />
              <text x="12" y="20" fill="#cbd5e1" font-size="8.5" font-weight="bold">2. SERVER SECURITY GUARD</text>

              <!-- Keycard Reader LED -->
              <circle id="${uid}-led" cx="206" cy="17" r="5" fill="#38bdf8" stroke="#0f172a" stroke-width="1.2" />

              <!-- Dedicated Packet Scanner Corridor (y: 34..78) -->
              <rect x="10" y="32" width="204" height="44" rx="6" fill="#020617" stroke="#1e293b" />
              <line x1="16" y1="54" x2="208" y2="54" stroke="#334155" stroke-width="1.5" stroke-dasharray="4 4" />

              <!-- Scanner Laser Beam (Corridor -> Server Session Vault) -->
              <g id="${uid}-beam" class="ac2-anim" opacity="0.25">
                ${isVertical ? `
                  <line x1="112" y1="76" x2="112" y2="116" stroke="#f43f5e" stroke-width="2" stroke-dasharray="3 3" />
                  <rect x="58" y="85" width="108" height="18" rx="4" fill="#4c0519" stroke="#f43f5e" />
                  <text x="112" y="97" text-anchor="middle" fill="#fda4af" font-size="7.2" font-weight="bold">✕ VAULT IGNORED</text>
                ` : `
                  <polygon points="94,76 130,76 144,116 80,116" fill="#06b6d4" fill-opacity="0.16" />
                  <line x1="112" y1="76" x2="112" y2="114" stroke="#22d3ee" stroke-width="2" marker-end="url(#${uid}-arr-cyan)" />
                `}
              </g>

              <!-- Server Session Vault Drawer -->
              <g transform="translate(10, 116)">
                <g id="${uid}-vault" class="ac2-anim">
                  <rect x="0" y="0" width="204" height="72" rx="7" fill="#0f172a" stroke="${isVertical ? '#475569' : '#0ea5e9'}" stroke-width="1.3" />
                  <text x="10" y="17" fill="#38bdf8" font-size="8" font-weight="bold">SERVER SESSION VAULT</text>
                  <rect x="128" y="6" width="68" height="16" rx="4" fill="${isVertical ? '#3b0717' : '#052e16'}" stroke="${isVertical ? '#f43f5e' : '#10b981'}" stroke-width="0.9" />
                  <text id="${uid}-vault-pill" x="162" y="17" text-anchor="middle" fill="${isVertical ? '#fda4af' : '#34d399'}" font-size="6.8" font-weight="bold">
                    ${isVertical ? 'SKIPPED ✕' : 'CHECKED ✓'}
                  </text>
                  <text x="10" y="36" fill="#f8fafc" font-size="8.2" font-weight="bold">sid=abc99 → Wiener</text>
                  <text x="10" y="50" fill="#94a3b8" font-size="7.8">Real Role: Standard User</text>
                  <text x="10" y="63" fill="${isVertical ? '#fb7185' : '#34d399'}" font-size="7.2">
                    ${isVertical ? 'Guard trusted client sticker instead' : 'Truth loaded from private vault'}
                  </text>
                </g>
              </g>

              <!-- Lock Check Panel (Role Check + Ownership Check) -->
              <g transform="translate(10, 198)">
                <g id="${uid}-lockcheck" class="ac2-anim">
                  <rect x="0" y="0" width="204" height="74" rx="7" fill="#0f172a" stroke="#334155" stroke-width="1.2" />
                  <text x="10" y="16" fill="#cbd5e1" font-size="8" font-weight="bold">3. LOCK CHECK</text>

                  <!-- Row 1: Role Check -->
                  <rect x="8" y="23" width="188" height="20" rx="4" fill="#020617" stroke="${isVertical ? '#f43f5e' : '#10b981'}" stroke-opacity="0.6" />
                  <text x="14" y="36" fill="#94a3b8" font-size="7.3">Role:</text>
                  <text x="44" y="36" fill="${isVertical ? '#fda4af' : '#6ee7b7'}" font-size="7.5" font-weight="bold">
                    ${isVertical ? 'Trusted "role=admin" ✕' : 'Standard User Verified ✓'}
                  </text>

                  <!-- Row 2: Owner Check -->
                  <rect x="8" y="47" width="188" height="20" rx="4" fill="#020617" stroke="${isHorizontal ? '#f59e0b' : isNormal ? '#10b981' : '#334155'}" stroke-opacity="0.7" />
                  <text x="14" y="60" fill="#94a3b8" font-size="7.3">Owner:</text>
                  <text x="50" y="60" fill="${isNormal ? '#6ee7b7' : isHorizontal ? '#fbbf24' : '#64748b'}" font-size="7.5" font-weight="bold">
                    ${isNormal ? 'Room 204 == Wiener ✓' : isHorizontal ? 'MISSING OWNER CHECK ✕' : 'Admin Door (No Owner)'}
                  </text>
                </g>
              </g>
            </g>

            <!-- Egress Branch Pipes (Zone 2 -> Zone 3 Doors) -->
            <path id="${uid}-pipe-admin" class="ac2-anim" d="M 448 72 L 495 72" fill="none" stroke="#334155" stroke-width="2" marker-end="url(#${uid}-arr-slate)" />
            <path id="${uid}-pipe-204" class="ac2-anim" d="M 448 72 C 472 72, 472 179, 495 179" fill="none" stroke="#334155" stroke-width="2" marker-end="url(#${uid}-arr-slate)" />
            <path id="${uid}-pipe-205" class="ac2-anim" d="M 448 72 C 472 72, 472 265, 495 265" fill="none" stroke="#334155" stroke-width="2" marker-end="url(#${uid}-arr-slate)" />

            <!-- ============================================================ -->
            <!-- ZONE 3: TARGET DESTINATION DOORS (x: 500..746)               -->
            <!-- ============================================================ -->

            <!-- Door A: Admin Penthouse (/admin) -->
            <g transform="translate(500, 18)" clip-path="url(#${uid}-clip-admin)">
              <!-- Interior Revealed When Breached -->
              <rect x="0" y="0" width="246" height="108" rx="9" fill="${isVertical ? '#2d0a16' : '#0b1120'}" stroke="${isVertical ? '#f43f5e' : '#334155'}" stroke-width="1.6" />
              <text x="14" y="21" fill="${isVertical ? '#fda4af' : '#94a3b8'}" font-size="8.5" font-weight="bold">ADMIN PENTHOUSE (/admin)</text>
              <text x="14" y="36" fill="#cbd5e1" font-size="7.5">Admin Only · Delete Users</text>
              <rect x="14" y="48" width="218" height="46" rx="6" fill="${isVertical ? '#4c0519' : '#0f172a'}" stroke="${isVertical ? '#fb7185' : '#1e293b'}" />
              <text x="123" y="68" text-anchor="middle" fill="${isVertical ? '#ffffff' : '#64748b'}" font-size="8.5" font-weight="bold">
                ${isVertical ? '🚨 CARLOS DELETED BY WIENER' : '🔒 BLOCKED FOR STANDARD USERS'}
              </text>
              <text x="123" y="83" text-anchor="middle" fill="${isVertical ? '#fda4af' : '#475569'}" font-size="7.2">
                ${isVertical ? 'Penthouse Vault Breached!' : 'Requires Real Admin Session'}
              </text>

              <!-- Sliding Vault Door Overlay (Slides right in vertical Step 3) -->
              <g id="${uid}-door-admin" class="ac2-door">
                <rect x="1" y="1" width="244" height="106" rx="8" fill="#0f172a" stroke="#334155" stroke-width="1.4" />
                <text x="16" y="22" fill="#94a3b8" font-size="8.5" font-weight="bold">ADMIN PENTHOUSE (/admin)</text>
                <text x="16" y="37" fill="#64748b" font-size="7.5">Admin Only · Delete Users</text>
                <rect x="16" y="50" width="214" height="42" rx="6" fill="#020617" stroke="#1e293b" />
                <!-- Mechanical Deadbolt Bar -->
                <g id="${uid}-bolt-admin" class="ac2-anim">
                  <rect x="26" y="61" width="44" height="20" rx="4" fill="#1e293b" stroke="#475569" />
                  <text id="${uid}-bolt-admin-txt" x="48" y="74" text-anchor="middle" fill="#cbd5e1" font-size="7.5" font-weight="bold">LOCKED</text>
                </g>
                <text id="${uid}-door-admin-status" x="148" y="74" text-anchor="middle" fill="#64748b" font-size="7.8" font-weight="bold">
                  Deadbolt Engaged
                </text>
              </g>
            </g>

            <!-- Label for Peer Rooms -->
            <text x="504" y="137" fill="#64748b" font-size="7.5" font-weight="bold">PEER ROOMS (/my-account · SEPARATE USER ROOMS)</text>

            <!-- Door B: Room 204 (Wiener) -->
            <g transform="translate(500, 142)" clip-path="url(#${uid}-clip-room)">
              <rect x="0" y="0" width="246" height="74" rx="8" fill="#052e16" stroke="#10b981" stroke-width="1.5" />
              <text x="14" y="21" fill="#6ee7b7" font-size="8.5" font-weight="bold">ROOM 204 · WIENER</text>
              <text x="14" y="38" fill="#d1fae5" font-size="8" font-weight="bold">✓ 200 OK · Wiener's Own Account</text>
              <text x="14" y="55" fill="#34d399" font-size="7.2">Owner matches Keycard #204</text>

              <!-- Sliding Door 204 -->
              <g id="${uid}-door-204" class="ac2-door">
                <rect x="1" y="1" width="244" height="72" rx="7" fill="#0f172a" stroke="${isNormal ? '#10b981' : '#334155'}" stroke-width="1.2" />
                <text x="14" y="21" fill="#cbd5e1" font-size="8.5" font-weight="bold">ROOM 204 · WIENER</text>
                <text x="14" y="38" fill="#64748b" font-size="7.5">Owner: Wiener (Standard User)</text>
                <rect x="14" y="46" width="218" height="19" rx="4" fill="#020617" stroke="#1e293b" />
                <text id="${uid}-door-204-txt" x="123" y="59" text-anchor="middle" fill="#94a3b8" font-size="7.3" font-weight="bold">
                  Awaiting Keycard Check
                </text>
              </g>
            </g>

            <!-- Door C: Room 205 (Carlos) -->
            <g transform="translate(500, 228)" clip-path="url(#${uid}-clip-room)">
              <rect x="0" y="0" width="246" height="74" rx="8" fill="${isHorizontal ? '#291404' : '#0b1120'}" stroke="${isHorizontal ? '#f59e0b' : '#334155'}" stroke-width="1.5" />
              <text x="14" y="21" fill="${isHorizontal ? '#fde68a' : '#94a3b8'}" font-size="8.5" font-weight="bold">ROOM 205 · CARLOS</text>
              <text x="14" y="39" fill="${isHorizontal ? '#fbbf24' : '#64748b'}" font-size="7.8" font-weight="bold">
                ${isHorizontal ? '⚠️ CARLOS\'S PRIVATE DATA EXPOSED' : '🛡️ Protected — Belongs to Carlos'}
              </text>
              <text x="14" y="56" fill="${isHorizontal ? '#fcd34d' : '#475569'}" font-size="7.2">
                ${isHorizontal ? 'Room opened without owner check!' : 'Owner lock stopped access'}
              </text>

              <!-- Sliding Door 205 -->
              <g id="${uid}-door-205" class="ac2-door">
                <rect x="1" y="1" width="244" height="72" rx="7" fill="#0f172a" stroke="${isHorizontal ? '#f59e0b' : '#334155'}" stroke-width="1.2" />
                <text x="14" y="21" fill="#cbd5e1" font-size="8.5" font-weight="bold">ROOM 205 · CARLOS</text>
                <text x="14" y="38" fill="#64748b" font-size="7.5">Owner: Carlos (Peer User)</text>
                <rect x="14" y="46" width="218" height="19" rx="4" fill="#020617" stroke="${isHorizontal ? '#f59e0b' : '#1e293b'}" stroke-dasharray="${isHorizontal ? '4 3' : 'none'}" />
                <text id="${uid}-door-205-txt" x="123" y="59" text-anchor="middle" fill="${isHorizontal ? '#fbbf24' : '#94a3b8'}" font-size="7.3" font-weight="bold">
                  ${isHorizontal ? '🔓 No Owner Check on Door' : '🔒 Owner Lock Ready'}
                </text>
              </g>
            </g>

            <!-- ============================================================ -->
            <!-- TRAVELING HTTP REQUEST PACKET                                -->
            <!-- ============================================================ -->
            <g id="${uid}-packet" class="ac2-anim" style="transform: translate(148px, 58px);">
              <rect x="0" y="0" width="80" height="28" rx="6" fill="${meta.packetFill}" stroke="${meta.packetStroke}" stroke-width="1.6" />
              <text x="40" y="12" text-anchor="middle" fill="#e2e8f0" font-size="7" font-weight="bold">sid=abc99</text>
              <text x="40" y="22" text-anchor="middle" fill="${meta.packetText}" font-size="7.4" font-weight="bold">${meta.packetLabel}</text>
            </g>
          </svg>
        </div>

        <!-- Plain-English Live Narrator Strip -->
        <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900/80 border border-slate-800/80 text-xs">
          <span id="${uid}-narrator" aria-live="${this.isPlaying ? 'off' : 'polite'}" class="font-medium ${meta.badgeTextClass}">
            ${meta.narrations[this.currentStep] || meta.narrations[0]}
          </span>
          <span class="text-[11px] font-mono text-slate-500">Access Control Theater</span>
        </div>
      </div>
    `;

        // Bind Mode Switchers
        this.container.querySelectorAll('button[data-mode]').forEach((btn) => {
            btn.onclick = () => this.setMode(btn.getAttribute('data-mode'));
        });

        // Bind Play / Pause & Replay
        const playBtn = document.getElementById(`${uid}-play-btn`);
        const replayBtn = document.getElementById(`${uid}-replay-btn`);
        if (playBtn) {
            playBtn.onclick = () => (this.isPlaying ? this.pause() : this.play());
        }
        if (replayBtn) {
            replayBtn.onclick = () => this.replay();
        }

        // Bind Step Pills (0..3)
        this.container.querySelectorAll('button[data-step]').forEach((btn) => {
            btn.onclick = () => {
                const idx = Number(btn.getAttribute('data-step'));
                this.step(idx);
            };
        });

        this._isRendered = true;
        this._applyStepVisuals();

        if (this.autoplay && !reducedMotion && !this.isPlaying) {
            this.play();
        }
    }

    _applyStepVisuals() {
        if (!this.container || !this._isRendered) return;

        const uid = this._uid;
        const mode = this.mode;
        const step = this.currentStep;
        const meta = this._getModeMeta(mode);
        const isNormal = mode === 'normal';
        const isVertical = mode === 'vertical';
        const isHorizontal = mode === 'horizontal';

        // 1. Update Step Pills & Play Button UI
        const activePillClass = isNormal
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 font-bold'
            : isVertical
                ? 'bg-rose-500/20 text-rose-300 border-rose-500/50 font-bold'
                : 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold';

        this.container.querySelectorAll('button[data-step]').forEach((btn) => {
            const idx = Number(btn.getAttribute('data-step'));
            const isActive = idx === step;
            btn.setAttribute('aria-pressed', String(isActive));
            btn.className = `ac2-step-btn ac2-focus px-2 py-1 rounded-md text-[10.5px] font-mono border transition-colors ${
                isActive ? activePillClass : 'text-slate-400 border-slate-800 bg-slate-950/70 hover:text-slate-200'
            }`;
        });

        const playBtn = document.getElementById(`${uid}-play-btn`);
        if (playBtn) {
            playBtn.setAttribute('aria-pressed', String(this.isPlaying));
            playBtn.textContent = this.isPlaying ? '⏸ Pause' : '▶ Play';
        }

        // 2. Update Narrator Strip
        const narratorEl = document.getElementById(`${uid}-narrator`);
        if (narratorEl) {
            narratorEl.setAttribute('aria-live', this.isPlaying ? 'off' : 'polite');
            narratorEl.textContent = meta.narrations[step] || meta.narrations[0];
        }

        // 3. Position Traveling HTTP Request Packet
        const packetEl = document.getElementById(`${uid}-packet`);
        if (packetEl) {
            let px = 148;
            let py = 58;
            if (step === 1) {
                px = 296;
                py = 58;
            } else if (step === 2) {
                px = 366;
                py = 58;
            } else if (step === 3) {
                px = 418;
                py = isVertical ? 58 : isHorizontal ? 251 : 165;
            }
            packetEl.style.transform = `translate(${px}px, ${py}px)`;
        }

        // 4. Claim Box Emphasis
        const claimBox = document.getElementById(`${uid}-claim-box`);
        if (claimBox) {
            const scale = step === 0 ? 'scale(1.03)' : 'scale(1)';
            claimBox.style.transform = `translate(16px, 218px) ${scale}`;
        }

        // 5. Keycard Reader LED & Scanner Beam & Vault Lift
        const ledEl = document.getElementById(`${uid}-led`);
        if (ledEl) {
            const ledColor = step === 0
                ? '#38bdf8'
                : step === 1
                    ? (isVertical ? '#fb7185' : '#22d3ee')
                    : (isNormal ? '#10b981' : isVertical ? '#f43f5e' : '#f59e0b');
            ledEl.setAttribute('fill', ledColor);
        }

        const beamEl = document.getElementById(`${uid}-beam`);
        if (beamEl) {
            beamEl.setAttribute('opacity', step >= 1 ? '1' : '0.2');
        }

        const vaultEl = document.getElementById(`${uid}-vault`);
        if (vaultEl) {
            vaultEl.style.transform = step >= 1 ? 'translateY(-3px)' : 'translateY(0px)';
        }

        const lockEl = document.getElementById(`${uid}-lockcheck`);
        if (lockEl) {
            lockEl.style.transform = step >= 2 ? 'translateY(-2px)' : 'translateY(0px)';
        }

        // 6. Egress Branch Pipes
        const pipeAdmin = document.getElementById(`${uid}-pipe-admin`);
        const pipe204 = document.getElementById(`${uid}-pipe-204`);
        const pipe205 = document.getElementById(`${uid}-pipe-205`);

        if (pipeAdmin) {
            const active = isVertical && step >= 2;
            pipeAdmin.setAttribute('stroke', active ? '#f43f5e' : '#334155');
            pipeAdmin.setAttribute('stroke-width', active ? '2.6' : '1.6');
            pipeAdmin.setAttribute('marker-end', `url(#${uid}-arr-${active ? 'rose' : 'slate'})`);
        }
        if (pipe204) {
            const active = isNormal && step >= 2;
            pipe204.setAttribute('stroke', active ? '#10b981' : '#334155');
            pipe204.setAttribute('stroke-width', active ? '2.6' : '1.6');
            pipe204.setAttribute('marker-end', `url(#${uid}-arr-${active ? 'green' : 'slate'})`);
        }
        if (pipe205) {
            const active = isHorizontal && step >= 2;
            pipe205.setAttribute('stroke', active ? '#f59e0b' : '#334155');
            pipe205.setAttribute('stroke-width', active ? '2.6' : '1.6');
            pipe205.setAttribute('marker-end', `url(#${uid}-arr-${active ? 'amber' : 'slate'})`);
        }

        // 7. Door Mechanical Latches & Sliding Panels
        const doorAdmin = document.getElementById(`${uid}-door-admin`);
        const boltAdmin = document.getElementById(`${uid}-bolt-admin`);
        const boltAdminTxt = document.getElementById(`${uid}-bolt-admin-txt`);
        const doorAdminStatus = document.getElementById(`${uid}-door-admin-status`);

        if (doorAdmin && boltAdmin && boltAdminTxt && doorAdminStatus) {
            if (isVertical && step === 3) {
                doorAdmin.style.transform = 'translateX(230px)';
                doorAdmin.style.opacity = '0.15';
            } else {
                doorAdmin.style.transform = 'translateX(0px)';
                doorAdmin.style.opacity = '1';
            }

            if (isVertical && step >= 2) {
                boltAdmin.style.transform = 'translateX(-12px)';
                boltAdminTxt.textContent = 'OPEN!';
                boltAdminTxt.setAttribute('fill', '#fda4af');
                doorAdminStatus.textContent = 'Sticker Bypassed Guard!';
                doorAdminStatus.setAttribute('fill', '#fb7185');
            } else if (!isVertical && step >= 2) {
                boltAdmin.style.transform = 'translateX(8px)';
                boltAdminTxt.textContent = 'LOCKED';
                boltAdminTxt.setAttribute('fill', '#6ee7b7');
                doorAdminStatus.textContent = 'Blocked (Standard User)';
                doorAdminStatus.setAttribute('fill', '#34d399');
            } else {
                boltAdmin.style.transform = 'translateX(0px)';
                boltAdminTxt.textContent = 'LOCKED';
                boltAdminTxt.setAttribute('fill', '#cbd5e1');
                doorAdminStatus.textContent = 'Deadbolt Engaged';
                doorAdminStatus.setAttribute('fill', '#64748b');
            }
        }

        const door204 = document.getElementById(`${uid}-door-204`);
        const door204Txt = document.getElementById(`${uid}-door-204-txt`);
        if (door204 && door204Txt) {
            if (isNormal && step === 3) {
                door204.style.transform = 'translateX(230px)';
                door204.style.opacity = '0.15';
            } else {
                door204.style.transform = 'translateX(0px)';
                door204.style.opacity = '1';
                if (isNormal && step >= 2) {
                    door204Txt.textContent = '✓ Owner Match — Unlocking';
                    door204Txt.setAttribute('fill', '#34d399');
                } else {
                    door204Txt.textContent = 'Awaiting Keycard Check';
                    door204Txt.setAttribute('fill', '#94a3b8');
                }
            }
        }

        const door205 = document.getElementById(`${uid}-door-205`);
        const door205Txt = document.getElementById(`${uid}-door-205-txt`);
        if (door205 && door205Txt) {
            if (isHorizontal && step === 3) {
                door205.style.transform = 'translateX(230px)';
                door205.style.opacity = '0.15';
            } else {
                door205.style.transform = 'translateX(0px)';
                door205.style.opacity = '1';
                if (isHorizontal && step >= 2) {
                    door205Txt.textContent = '⚠️ Missing Owner Check — Opening!';
                    door205Txt.setAttribute('fill', '#fbbf24');
                } else if (!isHorizontal && step >= 2) {
                    door205Txt.textContent = '🔒 Protected (Not Wiener\'s Room)';
                    door205Txt.setAttribute('fill', '#34d399');
                } else {
                    door205Txt.textContent = isHorizontal ? '🔓 No Owner Check on Door' : '🔒 Owner Lock Ready';
                    door205Txt.setAttribute('fill', isHorizontal ? '#fbbf24' : '#94a3b8');
                }
            }
        }
    }

    _scheduleNextStep() {
        this._clearTimer();
        if (!this.isPlaying) return;
        if (this.container && !this.container.isConnected) {
            this.isPlaying = false;
            return;
        }

        const delayMs = this.currentStep === 3 ? 2200 : 1350;
        this._timer = setTimeout(() => {
            if (!this.isPlaying) return;
            this.currentStep = (this.currentStep + 1) % 4;
            this._applyStepVisuals();
            this._scheduleNextStep();
        }, delayMs);
    }

    play() {
        if (this._prefersReducedMotion()) {
            this.isPlaying = false;
            this.currentStep = 3;
            this._applyStepVisuals();
            return;
        }
        this.isPlaying = true;
        this._applyStepVisuals();
        this._scheduleNextStep();
    }

    pause() {
        this._clearTimer();
        this.isPlaying = false;
        this._applyStepVisuals();
    }

    step(idx) {
        this._clearTimer();
        this.isPlaying = false;
        const parsed = Number(idx);
        const clamped = Number.isNaN(parsed) ? 0 : Math.max(0, Math.min(3, Math.floor(parsed)));
        this.currentStep = clamped;
        this._applyStepVisuals();
    }

    replay() {
        this._clearTimer();
        this.currentStep = 0;
        if (this._prefersReducedMotion()) {
            this.currentStep = 3;
            this.isPlaying = false;
            this._applyStepVisuals();
            return;
        }
        this.isPlaying = true;
        this._applyStepVisuals();
        this._scheduleNextStep();
    }

    setMode(newMode) {
        this._clearTimer();
        this.mode = this._normalizeMode(newMode);
        this.currentStep = 0;
        this.isPlaying = false;
        this.render();
    }
}
