/**
 * ConfinementBoundaryMotionGraphic
 * Standalone interactive SVG vector animation demonstrating directory traversal mechanics:
 * 1. Normal Confined Flow (Safe in-bounds asset retrieval)
 * 2. Directory Traversal Escape (Climbing parent inodes to /etc/passwd)
 * 3. Filter Evasion Mechanics:
 *    - Single-pass non-recursive stripping (....// -> ../)
 *    - Multi-tier double URL decoding (%252e%252e%252f -> %2e%2e%2f -> ../)
 *    - Null byte string termination (%00 impedance mismatch)
 */
export class ConfinementBoundaryMotionGraphic {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
        this.mode = options.initialMode || 'normal'; // 'normal' | 'escape' | 'evasion'
        this.evasionSubtype = 'strip'; // 'strip' | 'double_decode' | 'null_byte'
        this.trustedRoot = options.trustedRoot || '/var/www/images/';
        this.targetFile = options.targetFile || '/etc/passwd';
        this.normalFile = options.normalFile || '218.png';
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
        const isEscape = this.mode === 'escape';
        const isEvasion = this.mode === 'evasion';
        const isStrip = this.evasionSubtype === 'strip';
        const isDoubleDecode = this.evasionSubtype === 'double_decode';
        const isNullByte = this.evasionSubtype === 'null_byte';

        let badgeTitle = 'NORMAL FLOW: CONFINED WEB ROOT ASSET FETCH';
        let badgeColor = 'bg-emerald-400';
        if (isEscape) {
            badgeTitle = 'TRAVERSAL ESCAPE: VFS PARENT STEPPING TO ROOT';
            badgeColor = 'bg-rose-400';
        } else if (isEvasion) {
            badgeTitle = isStrip
                ? 'FILTER EVASION: NON-RECURSIVE SEQUENCE STRIPPING (....//)'
                : isDoubleDecode
                    ? 'FILTER EVASION: MULTI-TIER DOUBLE URL DECODING (%252e%252e%252f)'
                    : 'FILTER EVASION: NULL BYTE TERMINATION (%00 IMPEDANCE MISMATCH)';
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
        <div class="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800" role="group" aria-label="Traversal mode switcher">
          <button type="button" data-mode="normal" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isNormal ? 'bg-emerald-500/20 text-emerald-300 font-bold' : 'text-slate-400 hover:text-slate-200'}">
            Normal Flow
          </button>
          <button type="button" data-mode="escape" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isEscape ? 'bg-rose-500/20 text-rose-300 font-bold' : 'text-slate-400 hover:text-slate-200'}">
            Traversal Escape
          </button>
          <button type="button" data-mode="evasion" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isEvasion ? 'bg-amber-500/20 text-amber-300 font-bold' : 'text-slate-400 hover:text-slate-200'}">
            Filter Evasion
          </button>
        </div>
      </div>

      ${isEvasion ? `
      <!-- Subtype switcher for Filter Evasion -->
      <div class="flex flex-wrap items-center gap-1.5 mb-3 px-1">
        <span class="text-[10px] font-mono text-slate-400 uppercase">Evasion Pattern:</span>
        <button type="button" data-evasion="strip" class="px-2 py-0.5 rounded text-[10px] font-mono border ${isStrip ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold' : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'}">
          Single-Pass Strip (....//)
        </button>
        <button type="button" data-evasion="double_decode" class="px-2 py-0.5 rounded text-[10px] font-mono border ${isDoubleDecode ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold' : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'}">
          Double URL Decode (%252e)
        </button>
        <button type="button" data-evasion="null_byte" class="px-2 py-0.5 rounded text-[10px] font-mono border ${isNullByte ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold' : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'}">
          Null Byte (%00)
        </button>
      </div>
      ` : ''}

      <!-- Interactive SVG Directory Hierarchy & Trajectory Graphic -->
      <div class="relative rounded-xl bg-slate-900/80 border border-slate-800 p-3 overflow-hidden">
        <svg viewBox="0 0 680 270" class="w-full h-auto select-none" role="img" aria-label="Directory traversal motion graphic">
          <defs>
            <marker id="pt-arrow-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
            <marker id="pt-arrow-rose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
            </marker>
            <marker id="pt-arrow-amber" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
            </marker>
          </defs>

          <!-- 1. HTTP CLIENT INGRESS (Left Pane) -->
          <g transform="translate(15, 65)">
            <rect x="0" y="0" width="145" height="135" rx="8" fill="#0b1120" stroke="#1e293b" stroke-width="1.2" />
            <text x="12" y="22" fill="#38bdf8" font-size="9.5" font-family="JetBrains Mono" font-weight="bold">
              HTTP INGRESS REQUEST
            </text>

            <rect x="10" y="32" width="125" height="24" rx="4" fill="#0f172a" stroke="#334155" />
            <text x="18" y="47" fill="#94a3b8" font-size="8.5" font-family="JetBrains Mono">
              GET /image?filename=
            </text>

            <rect x="10" y="62" width="125" height="34" rx="4" fill="#020617" stroke="${isNormal ? '#10b981' : isEscape ? '#f43f5e' : '#f59e0b'}" stroke-width="1.2" />
            <text x="16" y="78" fill="${isNormal ? '#34d399' : isEscape ? '#fda4af' : '#fde68a'}" font-size="9" font-family="JetBrains Mono" font-weight="bold">
              ${isNormal ? this.normalFile : isEscape ? '../../../etc/passwd' : (isStrip ? '....//....//etc/passwd' : isDoubleDecode ? '%252e%252e%252fetc/passwd' : 'passwd%00.png')}
            </text>
            <text x="16" y="90" fill="#64748b" font-size="7.5" font-family="JetBrains Mono">
              ${isNormal ? 'Untainted safe filename' : isEscape ? 'Relative parent climbing' : (isStrip ? 'Nested strip evasion' : isDoubleDecode ? 'Double URL-encoded' : 'Null-byte termination')}
            </text>

            <rect x="10" y="103" width="125" height="22" rx="4" fill="#0f172a" />
            <text x="18" y="117" fill="#64748b" font-size="8" font-family="JetBrains Mono">
              Host: victim-store.net
            </text>
          </g>

          <!-- 2. RESOLUTION / PARSER PIPELINE (Middle Pane) -->
          <g transform="translate(180, 45)">
            <rect x="0" y="0" width="140" height="175" rx="8" fill="#090d16" stroke="${isNormal ? '#10b981' : isEscape ? '#f43f5e' : '#f59e0b'}" stroke-dasharray="3 3" stroke-width="1.2" />
            <text x="12" y="20" fill="#94a3b8" font-size="9" font-family="JetBrains Mono" font-weight="bold">
              PATH JOINER SINK
            </text>

            <rect x="10" y="30" width="120" height="30" rx="4" fill="#0f172a" stroke="#1e293b" />
            <text x="16" y="44" fill="#64748b" font-size="8" font-family="JetBrains Mono">BASE DIRECTORY</text>
            <text x="16" y="55" fill="#38bdf8" font-size="8" font-family="JetBrains Mono" font-weight="bold">/var/www/images/</text>

            <rect x="10" y="68" width="120" height="30" rx="4" fill="#0f172a" stroke="#1e293b" />
            <text x="16" y="82" fill="#64748b" font-size="8" font-family="JetBrains Mono">PARSER RESOLUTION</text>
            <text x="16" y="93" fill="${isNormal ? '#34d399' : isEscape ? '#fb7185' : '#fde68a'}" font-size="8" font-family="JetBrains Mono" font-weight="bold">
              ${isNormal ? 'Direct append' : isEscape ? 'POSIX parent walk' : (isStrip ? 'str_replace() pass' : isDoubleDecode ? 'Multi-tier decode' : 'libc open() \\0 stop')}
            </text>

            <rect x="10" y="106" width="120" height="30" rx="4" fill="#0f172a" stroke="#1e293b" />
            <text x="16" y="120" fill="#64748b" font-size="8" font-family="JetBrains Mono">CANONICAL TARGET</text>
            <text x="16" y="131" fill="${isNormal ? '#34d399' : '#fb7185'}" font-size="8" font-family="JetBrains Mono" font-weight="bold">
              ${isNormal ? '/var/www/images/218.png' : '/etc/passwd'}
            </text>

            <rect x="10" y="144" width="120" height="22" rx="4" fill="${isNormal ? '#052e16' : '#3b0717'}" stroke="${isNormal ? '#10b981' : '#f43f5e'}" stroke-width="1" />
            <text x="70" y="158" text-anchor="middle" fill="${isNormal ? '#34d399' : '#fda4af'}" font-size="8" font-family="JetBrains Mono" font-weight="bold">
              ${isNormal ? '✓ CONFINED TO ROOT' : '🚨 ROOT ESCAPE DETECTED'}
            </text>
          </g>

          <!-- 3. POSIX FILESYSTEM DIRECTORY HIERARCHY TREE (Right Pane) -->
          <g transform="translate(345, 15)">
            <rect x="0" y="0" width="320" height="240" rx="10" fill="#030712" stroke="#1e293b" stroke-width="1.2" />

            <!-- Level 0: System Root "/" (Privileged Zone) -->
            <rect x="12" y="12" width="296" height="58" rx="6" fill="#180a14" stroke="${!isNormal ? '#f43f5e' : '#334155'}" stroke-width="${!isNormal ? '1.8' : '1'}" />
            <text x="22" y="30" fill="${!isNormal ? '#fb7185' : '#94a3b8'}" font-size="9.5" font-family="JetBrains Mono" font-weight="bold">
              / (SYSTEM ROOT INODE - LOBBY)
            </text>
            <rect x="22" y="36" width="165" height="24" rx="4" fill="#0b1120" stroke="${!isNormal ? '#f43f5e' : '#334155'}" />
            <text x="30" y="52" fill="${!isNormal ? '#fda4af' : '#64748b'}" font-size="9" font-family="JetBrains Mono" font-weight="bold">
              🔑 /etc/passwd
            </text>
            <rect x="195" y="36" width="103" height="24" rx="4" fill="#0f172a" />
            <text x="202" y="52" fill="#64748b" font-size="8" font-family="JetBrains Mono">
              [ROOT CEILING]
            </text>

            <!-- Level 1: /var -->
            <rect x="28" y="80" width="280" height="34" rx="5" fill="#090d16" stroke="#1e293b" />
            <text x="40" y="101" fill="#cbd5e1" font-size="9" font-family="JetBrains Mono">
              📁 /var (Sub-Basement 1)
            </text>
            <text x="235" y="101" fill="#64748b" font-size="8" font-family="JetBrains Mono">inode 1042</text>

            <!-- Level 2: /var/www -->
            <rect x="44" y="122" width="264" height="34" rx="5" fill="#090d16" stroke="#1e293b" />
            <text x="56" y="143" fill="#cbd5e1" font-size="9" font-family="JetBrains Mono">
              📁 /var/www (Sub-Basement 2)
            </text>
            <text x="235" y="143" fill="#64748b" font-size="8" font-family="JetBrains Mono">inode 1049</text>

            <!-- Level 3: /var/www/images/ (CONFINEMENT JAIL) -->
            <rect x="60" y="164" width="248" height="66" rx="6" fill="${isNormal ? '#052e16' : '#140c0c'}" fill-opacity="${isNormal ? '0.4' : '0.2'}" stroke="${isNormal ? '#10b981' : '#f43f5e'}" stroke-dasharray="${isNormal ? 'none' : '4 3'}" stroke-width="1.8" />
            <text x="72" y="184" fill="${isNormal ? '#34d399' : '#fb7185'}" font-size="9" font-family="JetBrains Mono" font-weight="bold">
              TRUSTED WEB ROOT: /var/www/images/
            </text>

            <!-- 218.png (Safe Child Asset) -->
            <rect x="72" y="192" width="135" height="28" rx="4" fill="#0b1120" stroke="${isNormal ? '#10b981' : '#334155'}" stroke-width="${isNormal ? '1.4' : '1'}" />
            <text x="82" y="210" fill="${isNormal ? '#6ee7b7' : '#64748b'}" font-size="8.5" font-family="JetBrains Mono">
              🖼️ 218.png
            </text>
            <rect x="215" y="192" width="85" height="28" rx="4" fill="#0f172a" />
            <text x="222" y="210" fill="${isNormal ? '#34d399' : '#64748b'}" font-size="8" font-family="JetBrains Mono">
              ${isNormal ? '✓ In-bounds' : 'Unreferenced'}
            </text>
          </g>

          <!-- 4. DYNAMIC ANIMATION TRAJECTORIES -->
          <line x1="160" y1="130" x2="175" y2="130" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="3 3" />

          ${isNormal ? `
            <!-- Mode 1: Normal Confined Trajectory -->
            <path d="M 320 130 C 350 130, 370 205, 417 205" fill="none" stroke="#10b981" stroke-width="2.2" marker-end="url(#pt-arrow-green)" />
            <circle r="4.5" fill="#34d399">
              <animateMotion dur="2.2s" repeatCount="indefinite" path="M 160 130 L 180 130 L 320 130 C 350 130, 370 205, 417 205" />
            </circle>
          ` : isEscape ? `
            <!-- Mode 2: Traversal Escape Trajectory -->
            <path d="M 320 130 C 340 130, 360 205, 400 205 C 410 170, 390 140, 400 135 C 410 110, 390 95, 400 90 C 405 60, 375 50, 420 50" fill="none" stroke="#f43f5e" stroke-width="2.4" marker-end="url(#pt-arrow-rose)" stroke-dasharray="6 4" />
            <circle r="5.5" fill="#fb7185">
              <animateMotion dur="2.8s" repeatCount="indefinite" path="M 160 130 L 320 130 C 340 130, 360 205, 400 205 C 410 170, 390 140, 400 135 C 410 110, 390 95, 400 90 C 405 60, 375 50, 420 50" />
            </circle>

            <!-- Traversal Hop Step Badges -->
            <rect x="330" y="170" width="60" height="18" rx="3" fill="#1e1b2e" stroke="#f43f5e" stroke-width="1" />
            <text x="335" y="182" fill="#fda4af" font-size="7.5" font-family="JetBrains Mono">1. [..] climb</text>

            <rect x="330" y="112" width="60" height="18" rx="3" fill="#f43f5e" stroke="#f43f5e" stroke-width="1" />
            <text x="335" y="124" fill="#fda4af" font-size="7.5" font-family="JetBrains Mono">2. [..] climb</text>

            <rect x="330" y="68" width="60" height="18" rx="3" fill="#1e1b2e" stroke="#f43f5e" stroke-width="1" />
            <text x="335" y="80" fill="#fda4af" font-size="7.5" font-family="JetBrains Mono">3. [..] ESCAPE</text>
          ` : `
            <!-- Mode 3: Filter Evasion Trajectory -->
            <path d="M 320 130 C 350 130, 370 50, 420 50" fill="none" stroke="#f59e0b" stroke-width="2.2" marker-end="url(#pt-arrow-amber)" stroke-dasharray="5 3" />
            <circle r="5" fill="#fbbf24">
              <animateMotion dur="2.4s" repeatCount="indefinite" path="M 160 130 L 320 130 C 350 130, 370 50, 420 50" />
            </circle>
            <!-- Evasion Mechanism Label Badge -->
            <rect x="220" y="10" width="240" height="24" rx="4" fill="#1a1405" stroke="#f59e0b" stroke-width="1.2" />
            <text x="340" y="26" text-anchor="middle" fill="#fde68a" font-size="8" font-family="JetBrains Mono" font-weight="bold">
              ${isStrip
                ? 'INNER [../] STRIPPED -> OUTER FUSES TO ../'
                : isDoubleDecode
                    ? 'PASS 1 (PROXY): %2e -> PASS 2 (APP): ../'
                    : 'APP CHECKS .png (OK) -> LIBC OPEN STOPS AT \\0'}
            </text>
          `}
        </svg>
      </div>

      <!-- Real-Time Educational Readout Banner -->
      <div class="mt-2.5 flex items-center justify-between text-[11px] font-mono">
        <span class="${isNormal ? 'text-emerald-400' : isEscape ? 'text-rose-400' : 'text-amber-400'}">
          ${isNormal
                ? '✓ Normal Execution: Filesystem pointer is strictly confined within /var/www/images/'
                : isEscape
                    ? '🚨 Boundary Escaped: Three "../" parent pointers step images -> www -> var -> root (/), opening /etc/passwd'
                    : isStrip
                        ? '⚠ Flawed Sanitization: Single-pass replace("..//", "") collapses outer fragments into an active traversal step'
                        : isDoubleDecode
                            ? '⚠ Double URL Decoding: WAF checks Pass 1 (%2e%2e%2f), while application code decodes Pass 2 (../../)'
                            : '⚠ Parser Differential: High-level language measures string length; low-level C runtime terminates string at \\0'}
        </span>
        <span class="text-slate-500">POSIX VFS Resolution Engine</span>
      </div>
    `;

        // Wire event handlers
        const normalBtn = this.container.querySelector('button[data-mode="normal"]');
        const escapeBtn = this.container.querySelector('button[data-mode="escape"]');
        const evasionBtn = this.container.querySelector('button[data-mode="evasion"]');
        const stripBtn = this.container.querySelector('button[data-evasion="strip"]');
        const doubleDecodeBtn = this.container.querySelector('button[data-evasion="double_decode"]');
        const nullByteBtn = this.container.querySelector('button[data-evasion="null_byte"]');

        if (normalBtn) normalBtn.onclick = () => this.setMode('normal');
        if (escapeBtn) escapeBtn.onclick = () => this.setMode('escape');
        if (evasionBtn) evasionBtn.onclick = () => this.setMode('evasion');
        if (stripBtn) stripBtn.onclick = () => this.setEvasionSubtype('strip');
        if (doubleDecodeBtn) doubleDecodeBtn.onclick = () => this.setEvasionSubtype('double_decode');
        if (nullByteBtn) nullByteBtn.onclick = () => this.setEvasionSubtype('null_byte');
    }

    setMode(newMode) {
        this.mode = newMode;
        this.render();
    }

    setEvasionSubtype(newSubtype) {
        this.evasionSubtype = newSubtype;
        this.render();
    }
}
