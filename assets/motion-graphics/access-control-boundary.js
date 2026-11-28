/**
 * AccessControlMotionGraphic
 * Interactive SVG vector animation demonstrating authorization models:
 * 1. Normal Authorized Flow (Strict ACL Enforcement)
 * 2. Vertical Privilege Escalation (Standard User -> Admin Fortress Breakout)
 * 3. Horizontal Privilege Escalation (IDOR / Cross-Tenant Boundary Jump)
 */
export class AccessControlMotionGraphic {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
        this.mode = options.initialMode || 'normal'; // 'normal' | 'vertical' | 'horizontal'
    }

    setContainer(container) {
        this.container = typeof container === 'string' ? document.getElementById(container) : container;
    }

    render() {
        if (!this.container) {
            this.container = document.getElementById(this.containerId);
        }
        if (!this.container) return;

        const isNormal = this.mode === 'normal';
        const isVertical = this.mode === 'vertical';
        const isHorizontal = this.mode === 'horizontal';

        let badgeTitle = 'NORMAL FLOW: STRICT SERVER-SIDE AUTHORIZATION';
        let badgeColor = 'bg-emerald-400';
        if (isVertical) {
            badgeTitle = 'VERTICAL ESCALATION: STANDARD USER TO ADMIN TIERS';
            badgeColor = 'bg-rose-400';
        } else if (isHorizontal) {
            badgeTitle = 'HORIZONTAL ESCALATION: IDOR / LATERAL TENANT JUMP';
            badgeColor = 'bg-amber-400';
        }

        this.container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full ${badgeColor}"></span>
          <span class="text-xs font-mono font-bold text-slate-200">
            ${badgeTitle}
          </span>
        </div>
        <div class="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800" role="group" aria-label="Access control mode switcher">
          <button type="button" data-mode="normal" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isNormal ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-400 hover:text-slate-200'}">
            Normal Flow
          </button>
          <button type="button" data-mode="vertical" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isVertical ? 'bg-rose-500/20 text-rose-300 font-bold' : 'text-slate-400 hover:text-slate-200'}">
            Vertical Escalation
          </button>
          <button type="button" data-mode="horizontal" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isHorizontal ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-slate-200'}">
            Horizontal IDOR
          </button>
        </div>
      </div>

      <!-- Interactive SVG Access Control Cockpit Visual -->
      <div class="relative rounded-lg bg-slate-900/70 border border-slate-800/80 p-3 overflow-hidden">
        <svg viewBox="0 0 580 230" class="w-full h-auto select-none" role="img" aria-label="Access Control Architectural Visualizer">
          <defs>
            <!-- Markers -->
            <marker id="ac-arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
            <marker id="ac-arrow-red" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
            </marker>
            <marker id="ac-arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>

            <!-- Gradients -->
            <linearGradient id="ac-pipe-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stop-color="#38bdf8" />
              <stop offset="100%" stop-color="${isNormal ? '#10b981' : isVertical ? '#f43f5e' : '#f59e0b'}" />
            </linearGradient>

            <filter id="ac-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <!-- 1. ACTOR IDENTIFIER (Left Panel) -->
          <g transform="translate(15, 45)">
            <rect x="0" y="0" width="125" height="140" rx="10" fill="#0f172a" stroke="#38bdf8" stroke-width="1.6" />
            <circle cx="62" cy="32" r="16" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5" />
            <path d="M 52 42 C 52 36, 72 36, 72 42" stroke="#38bdf8" stroke-width="1.5" fill="none" />
            <circle cx="62" cy="28" r="6" fill="#38bdf8" />

            <text x="62" y="65" text-anchor="middle" fill="#f8fafc" font-size="10" font-family="JetBrains Mono" font-weight="bold">
              ${isVertical ? 'wiener (TAMPERED)' : 'wiener (CLIENT)'}
            </text>
            <rect x="15" y="76" width="95" height="20" rx="4" fill="#020617" stroke="#334155" />
            <text x="62" y="90" text-anchor="middle" fill="#94a3b8" font-size="9" font-family="JetBrains Mono">
              ${isVertical ? 'role: admin [FORGED]' : isHorizontal ? 'id: carlos [IDOR]' : 'role: user (std)'}
            </text>

            <rect x="15" y="103" width="95" height="22" rx="4" fill="${isNormal ? '#064e3b' : isVertical ? '#4c0519' : '#451a03'}" />
            <text x="62" y="117" text-anchor="middle" fill="${isNormal ? '#34d399' : isVertical ? '#fb7185' : '#fbbf24'}" font-size="8.5" font-family="JetBrains Mono" font-weight="bold">
              ${isNormal ? 'AUTH LEVEL: 1' : isVertical ? 'ATTEMPT: TIER 10' : 'LATERAL PROBE'}
            </text>
          </g>

          <!-- 2. ACCESS CONTROL GATEKEEPER / PDP (Policy Decision Point) -->
          <g transform="translate(180, 25)">
            <rect x="0" y="0" width="135" height="175" rx="10" fill="#0b1329" stroke="${isNormal ? '#10b981' : isVertical ? '#f43f5e' : '#f59e0b'}" stroke-width="1.8" />
            <text x="67" y="24" text-anchor="middle" fill="#cbd5e1" font-size="9.5" font-family="JetBrains Mono" font-weight="bold">
              AUTHORIZATION
            </text>
            <text x="67" y="37" text-anchor="middle" fill="#64748b" font-size="8" font-family="JetBrains Mono">
              DECISION ENGINE (PDP)
            </text>

            <!-- Rules Matrix Inside PDP -->
            <rect x="10" y="50" width="115" height="32" rx="5" fill="#0f172a" stroke="#1e293b" />
            <text x="18" y="64" fill="#94a3b8" font-size="8" font-family="JetBrains Mono">CHECK 1: ROLE</text>
            <text x="18" y="75" fill="${isNormal ? '#34d399' : isVertical ? '#f43f5e' : '#94a3b8'}" font-size="8.5" font-family="JetBrains Mono" font-weight="bold">
              ${isNormal ? 'Enforced server-side' : isVertical ? 'Missing/Client-trusted!' : 'Valid User Role'}
            </text>

            <rect x="10" y="90" width="115" height="32" rx="5" fill="#0f172a" stroke="#1e293b" />
            <text x="18" y="104" fill="#94a3b8" font-size="8" font-family="JetBrains Mono">CHECK 2: OWNER</text>
            <text x="18" y="115" fill="${isNormal ? '#34d399' : isHorizontal ? '#f59e0b' : '#94a3b8'}" font-size="8.5" font-family="JetBrains Mono" font-weight="bold">
              ${isNormal ? 'Match: uid == owner' : isHorizontal ? 'Bypassed! No check' : 'Own resources'}
            </text>

            <!-- Gate Verdict Badge -->
            <rect x="10" y="132" width="115" height="28" rx="5" fill="${isNormal ? '#052e16' : isVertical ? '#3b0717' : '#291404'}" stroke="${isNormal ? '#10b981' : isVertical ? '#f43f5e' : '#f59e0b'}" stroke-width="1.2" />
            <text x="67" y="149" text-anchor="middle" fill="${isNormal ? '#34d399' : isVertical ? '#fda4af' : '#fde68a'}" font-size="8.5" font-family="JetBrains Mono" font-weight="bold">
              ${isNormal ? '200 OK (AUTHORIZED)' : isVertical ? 'FAILED: PRIV ESCALATION' : 'FAILED: IDOR BREACH'}
            </text>
          </g>

          <!-- 3. TARGET RESOURCES (Right Side Tiers) -->
          <!-- Tier A: Administrator Panel (Vertical Target) -->
          <g transform="translate(365, 20)">
            <rect x="0" y="0" width="200" height="85" rx="8" fill="#140710" stroke="${isVertical ? '#f43f5e' : '#334155'}" stroke-width="${isVertical ? '2' : '1'}" />
            <div class="p-2"></div>
            <text x="15" y="22" fill="${isVertical ? '#fb7185' : '#94a3b8'}" font-size="9" font-family="JetBrains Mono" font-weight="bold">
              ADMINISTRATIVE TIER (/admin)
            </text>
            <text x="15" y="38" fill="#cbd5e1" font-size="8.5" font-family="JetBrains Mono">
              POST /admin/delete?user=carlos
            </text>
            <text x="15" y="52" fill="#64748b" font-size="8" font-family="JetBrains Mono">
              Privilege: Requires Role "Admin" (UID 0)
            </text>
            <rect x="15" y="60" width="170" height="16" rx="3" fill="${isVertical ? '#4c0519' : '#0f172a'}" />
            <text x="22" y="72" fill="${isVertical ? '#fecdd3' : '#64748b'}" font-size="8" font-family="JetBrains Mono" font-weight="bold">
              ${isVertical ? '🚨 CRITICAL: CARLOS DELETED BY WIENER' : 'RESTRICTED TO LEVEL 10'}
            </text>
          </g>

          <!-- Tier B: Lateral User Accounts (Horizontal IDOR Target) -->
          <g transform="translate(365, 120)">
            <rect x="0" y="0" width="200" height="85" rx="8" fill="#150d03" stroke="${isHorizontal ? '#f59e0b' : '#334155'}" stroke-width="${isHorizontal ? '2' : '1'}" />
            <text x="15" y="22" fill="${isHorizontal ? '#fbbf24' : '#94a3b8'}" font-size="9" font-family="JetBrains Mono" font-weight="bold">
              USER TENANTS (/my-account?id=...)
            </text>
            <text x="15" y="38" fill="#cbd5e1" font-size="8.5" font-family="JetBrains Mono">
              Target ID: carlos (API Key & SSN Exfiltrated)
            </text>
            <text x="15" y="52" fill="#64748b" font-size="8" font-family="JetBrains Mono">
              Privilege: Standard User (Horizontal peer)
            </text>
            <rect x="15" y="60" width="170" height="16" rx="3" fill="${isHorizontal ? '#451a03' : '#0f172a'}" />
            <text x="22" y="72" fill="${isHorizontal ? '#fef3c7' : '#64748b'}" font-size="8" font-family="JetBrains Mono" font-weight="bold">
              ${isHorizontal ? '⚠️ IDOR HIT: CARLOS PRIVATE DATA LEAKED' : isNormal ? 'CONFINED TO WIENER (UID 104)' : 'TENANT ISOLATION'}
            </text>
          </g>

          <!-- CONNECTING FLOW LINES & TRAVELING BADGES -->
          <!-- Ingress Path: Actor -> PDP -->
          <line x1="140" y1="115" x2="180" y2="115" stroke="url(#ac-pipe-grad)" stroke-width="2.2" />

          ${isNormal ? `
            <!-- Normal: Validated into Standard User Tier -->
            <path d="M 315 115 C 335 115, 340 162, 365 162" fill="none" stroke="#10b981" stroke-width="2.2" marker-end="url(#ac-arrow-green)" />
            <circle r="4.5" fill="#34d399" filter="url(#ac-glow)">
              <animateMotion dur="2.4s" repeatCount="indefinite" path="M 140 115 L 180 115 L 315 115 C 335 115, 340 162, 365 162" />
            </circle>
          ` : isVertical ? `
            <!-- Vertical: Bypasses check and climbs upward into Admin Tier -->
            <path d="M 315 115 C 335 115, 340 62, 365 62" fill="none" stroke="#f43f5e" stroke-width="2.4" marker-end="url(#ac-arrow-red)" />
            <circle r="5" fill="#fb7185" filter="url(#ac-glow)">
              <animateMotion dur="2.4s" repeatCount="indefinite" path="M 140 115 L 180 115 L 315 115 C 335 115, 340 62, 365 62" />
            </circle>
          ` : `
            <!-- Horizontal: Pierces lateral boundaries between peer accounts -->
            <path d="M 315 115 C 335 115, 340 162, 365 162" fill="none" stroke="#f59e0b" stroke-width="2.4" marker-end="url(#ac-arrow-amber)" />
            <circle r="5" fill="#fcd34d" filter="url(#ac-glow)">
              <animateMotion dur="2.4s" repeatCount="indefinite" path="M 140 115 L 180 115 L 315 115 C 335 115, 340 162, 365 162" />
            </circle>
          `}
        </svg>
      </div>

      <div class="mt-2.5 flex items-center justify-between text-[11px] font-mono">
        <span class="${isNormal ? 'text-emerald-400' : isVertical ? 'text-rose-400' : 'text-amber-400'}">
          ${isNormal
                ? '✓ Proper Enforcement: Server inspects authenticated session identity and blocks unauthorized elevation'
                : isVertical
                    ? '🚨 Vertical Escalation: Low-privilege user accesses admin actions due to missing role checks'
                    : '⚠️ Horizontal IDOR: Attacker accesses peer data because object IDs are trusted directly from user input'}
        </span>
        <span class="text-slate-500">Access Control Decision Engine</span>
      </div>
    `;

        const normalBtn = this.container.querySelector('button[data-mode="normal"]');
        const verticalBtn = this.container.querySelector('button[data-mode="vertical"]');
        const horizontalBtn = this.container.querySelector('button[data-mode="horizontal"]');

        if (normalBtn) normalBtn.onclick = () => this.setMode('normal');
        if (verticalBtn) verticalBtn.onclick = () => this.setMode('vertical');
        if (horizontalBtn) horizontalBtn.onclick = () => this.setMode('horizontal');
    }

    setMode(newMode) {
        this.mode = newMode;
        this.render();
    }
}
