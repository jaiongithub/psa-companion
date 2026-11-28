/**
 * CommandInjectionMotionGraphic
 * Interactive SVG + SMIL vector animation demonstrating how shell argument concatenation
 * splits a single command into multiple OS child processes via `;` or `|`.
 */
export class CommandInjectionMotionGraphic {
    constructor(containerId, options = {}) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
        this.mode = this._normalizeMode(options.initialMode || 'normal'); // 'normal' | 'semicolon' | 'pipe'
        this.baseCommand = options.baseCommand || './stockreport.sh';
        this.normalArg = options.normalArg || 'storeId=1';
        this.injectedCmd = options.injectedCmd || '| whoami';
    }

    _normalizeMode(mode) {
        if (mode === 'injection' || mode === 'pipe') return 'pipe';
        if (mode === 'semicolon') return 'semicolon';
        return 'normal';
    }

    setContainer(container) {
        this.container = typeof container === 'string' ? document.getElementById(container) : container;
    }

    render() {
        if (!this.container) {
            this.container = document.getElementById(this.containerId);
        }
        if (!this.container) return;

        const mode = this._normalizeMode(this.mode);
        const isNormal = mode === 'normal';
        const isSemicolon = mode === 'semicolon';
        const isPipe = mode === 'pipe';
        const operatorChar = isSemicolon ? ';' : '|';

        const headerBadgeColor = isNormal ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse';
        const headerTitle = isNormal
            ? 'NORMAL DATA: SINGLE COMMAND WITH SAFE ARGUMENT'
            : isSemicolon
                ? 'SEMICOLON (;): SEQUENTIAL COMMAND SPLIT'
                : 'PIPE (|): PIPED COMMAND HIJACK';
        const headerTextClass = isNormal ? 'text-emerald-300' : 'text-rose-300';

        const footerSummary = isNormal
            ? '✓ No shell operator found — "1" stays a harmless storeId argument'
            : isSemicolon
                ? '⚠ ";" ends Process 1 and immediately launches Process 2 ("whoami")'
                : '⚠ "|" spawns Process 2 ("whoami") and sends its output back in the response';

        this.container.innerHTML = `
      <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div class="flex items-center gap-2">
          <span class="w-2.5 h-2.5 rounded-full ${headerBadgeColor}"></span>
          <span class="text-xs font-mono font-bold ${headerTextClass}">
            ${headerTitle}
          </span>
        </div>
        <div class="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800" role="group" aria-label="Shell command execution mode switcher">
          <button type="button" data-mode="normal" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isNormal ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40' : 'text-slate-400 hover:text-slate-200'}">
            Normal Data
          </button>
          <button type="button" data-mode="semicolon" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isSemicolon ? 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40' : 'text-slate-400 hover:text-slate-200'}">
            Semicolon (;)
          </button>
          <button type="button" data-mode="pipe" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${isPipe ? 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40' : 'text-slate-400 hover:text-slate-200'}">
            Pipe (|)
          </button>
        </div>
      </div>

      <!-- Interactive SVG Shell Tokenizer & Process Split Visualizer -->
      <div class="relative rounded-xl bg-slate-950/90 border border-slate-800 p-3 sm:p-4 overflow-hidden">
        <svg viewBox="0 0 760 315" class="w-full h-auto select-none font-mono" role="img" aria-label="Interactive shell command tokenizer and process execution diagram">
          <defs>
            <pattern id="ci-grid-dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1" fill="#1e293b" opacity="0.6" />
            </pattern>
            <marker id="ci-arr-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#06b6d4" />
            </marker>
            <marker id="ci-arr-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
            </marker>
            <marker id="ci-arr-rose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
            </marker>
            <filter id="ci-glow-rose" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect width="760" height="315" fill="url(#ci-grid-dots)" />

          <!-- 1. HTTP INPUT PANEL (Top Left) -->
          <g transform="translate(16, 14)">
            <rect x="0" y="0" width="172" height="82" rx="8" fill="#0b1120" stroke="#38bdf8" stroke-width="1.4" />
            <text x="12" y="19" fill="#38bdf8" font-size="8.5" font-weight="bold">HTTP INPUT</text>
            <text x="12" y="32" fill="#64748b" font-size="7.5">POST /product/stock</text>

            <rect x="10" y="40" width="152" height="32" rx="5" fill="#020617" stroke="${isNormal ? '#10b981' : '#f43f5e'}" stroke-width="1.1" />
            <text x="18" y="54" fill="#94a3b8" font-size="7.5">productId=1</text>
            <text x="18" y="66" font-size="8.5" font-weight="bold">
              <tspan fill="#94a3b8">storeId=</tspan><tspan fill="#34d399">1</tspan>${!isNormal ? `<tspan fill="#fb7185"> ${operatorChar} whoami</tspan>` : ''}
            </text>
          </g>

          <!-- Request Arrow: HTTP Input -> Live Shell Strip -->
          <line x1="188" y1="55" x2="210" y2="55" stroke="#06b6d4" stroke-width="1.8" stroke-dasharray="3 3" marker-end="url(#ci-arr-cyan)" />
          <circle r="3.5" fill="#22d3ee">
            <animateMotion dur="1.5s" repeatCount="indefinite" path="M 188 55 L 210 55" />
          </circle>

          <!-- 2. TOKEN-COLORIZED LIVE SHELL STRIP (Top Right) -->
          <g transform="translate(214, 14)">
            <rect x="0" y="0" width="530" height="82" rx="8" fill="#0b1120" stroke="${isNormal ? '#334155' : '#f43f5e'}" stroke-width="1.5" />
            <text x="14" y="18" fill="#94a3b8" font-size="8.5" font-weight="bold">TOKEN-COLORIZED LIVE SHELL STRIP (/bin/sh)</text>
            <text x="516" y="18" text-anchor="end" fill="${isNormal ? '#34d399' : '#fb7185'}" font-size="8" font-weight="bold">
              ${isNormal ? '1 INTACT COMMAND' : isSemicolon ? 'SPLIT AT ";" OPERATOR' : 'SPLIT AT "|" OPERATOR'}
            </text>

            <!-- Token 1: Program -->
            <rect x="14" y="28" width="136" height="40" rx="6" fill="#1e293b" stroke="#94a3b8" stroke-width="1.2" />
            <text x="82" y="45" text-anchor="middle" fill="#f8fafc" font-size="9" font-weight="bold">[ ./stockreport.sh ]</text>
            <text x="82" y="59" text-anchor="middle" fill="#cbd5e1" font-size="7">PROGRAM</text>

            <!-- Token 2: Input 1 -->
            <rect x="158" y="28" width="52" height="40" rx="6" fill="#083344" stroke="#06b6d4" stroke-width="1.2" />
            <text x="184" y="45" text-anchor="middle" fill="#67e8f9" font-size="9.5" font-weight="bold">[ 1 ]</text>
            <text x="184" y="59" text-anchor="middle" fill="#22d3ee" font-size="7">INPUT 1</text>

            <!-- Token 3: User Data -->
            <rect x="218" y="28" width="52" height="40" rx="6" fill="#052e16" stroke="#10b981" stroke-width="1.3" />
            <text x="244" y="45" text-anchor="middle" fill="#6ee7b7" font-size="9.5" font-weight="bold">[ 1 ]</text>
            <text x="244" y="59" text-anchor="middle" fill="#34d399" font-size="7">DATA</text>

            ${isNormal ? `
              <!-- Calm intact status -->
              <rect x="282" y="28" width="234" height="40" rx="6" fill="#052e16" fill-opacity="0.3" stroke="#10b981" stroke-dasharray="4 3" stroke-width="1.1" />
              <text x="399" y="46" text-anchor="middle" fill="#34d399" font-size="8.5" font-weight="bold">No Splitter Operator</text>
              <text x="399" y="59" text-anchor="middle" fill="#6ee7b7" font-size="7.2">All tokens stay inside one process</text>
            ` : `
              <!-- Rose COMMAND SPLITTER Wedge -->
              <g filter="url(#ci-glow-rose)">
                <polygon points="280,25 388,25 388,68 342,68 334,78 326,68 280,68" fill="#4c0519" stroke="#fb7185" stroke-width="1.8">
                  <animate attributeName="stroke-opacity" values="1;0.45;1" dur="1.4s" repeatCount="indefinite" />
                </polygon>
                <text x="334" y="44" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="bold">[ ${operatorChar} ]</text>
                <text x="334" y="59" text-anchor="middle" fill="#fda4af" font-size="6.8" font-weight="bold">COMMAND SPLITTER</text>
              </g>

              <!-- Injected Command Token -->
              <rect x="398" y="28" width="118" height="40" rx="6" fill="#2d0a16" stroke="#f43f5e" stroke-width="1.5" />
              <text x="457" y="45" text-anchor="middle" fill="#fda4af" font-size="9.5" font-weight="bold">[ whoami ]</text>
              <text x="457" y="59" text-anchor="middle" fill="#fb7185" font-size="7" font-weight="bold">NEW COMMAND</text>
            `}
          </g>

          <!-- Connector Trace: Shell Strip -> /bin/sh Execution -->
          ${isNormal ? `
            <line x1="408" y1="96" x2="408" y2="128" stroke="#10b981" stroke-width="2" marker-end="url(#ci-arr-green)" />
            <circle r="4" fill="#34d399">
              <animateMotion dur="2.6s" repeatCount="indefinite" path="M 408 96 L 408 216 L 574 216" />
            </circle>
          ` : `
            <!-- Wedge Crack Trace driving straight into the /bin/sh split -->
            <path d="M 548 92 L 548 112 L 280 112 L 280 130" fill="none" stroke="#f43f5e" stroke-width="2" stroke-dasharray="4 3" marker-end="url(#ci-arr-rose)" />
            <circle r="4" fill="#fb7185">
              <animateMotion dur="1.4s" repeatCount="indefinite" path="M 548 92 L 548 112 L 280 112 L 280 130" />
            </circle>
          `}

          <!-- 3. /bin/sh EXECUTION STAGE (Bottom Left & Center) -->
          ${isNormal ? `
            <!-- Intact /bin/sh Execution Box -->
            <g transform="translate(16, 132)">
              <rect x="0" y="0" width="528" height="168" rx="10" fill="#0b1120" stroke="#10b981" stroke-width="1.6" />
              <text x="16" y="22" fill="#34d399" font-size="9.5" font-weight="bold">/bin/sh EXECUTION — SINGLE CHILD PROCESS</text>

              <rect x="18" y="36" width="492" height="114" rx="8" fill="#0f172a" stroke="#10b981" stroke-width="1.4" />
              <text x="34" y="58" fill="#6ee7b7" font-size="10.5" font-weight="bold">Program 1 (PID 3103): stockreport.sh</text>

              <rect x="386" y="42" width="108" height="22" rx="4" fill="#052e16" stroke="#10b981" />
              <text x="440" y="57" text-anchor="middle" fill="#34d399" font-size="8" font-weight="bold">SINGLE PROCESS</text>

              <rect x="34" y="72" width="460" height="32" rx="5" fill="#020617" stroke="#334155" />
              <text x="46" y="92" font-size="9.5" font-weight="bold">
                <tspan fill="#94a3b8">$ </tspan><tspan fill="#f8fafc">./stockreport.sh</tspan> <tspan fill="#22d3ee">1</tspan> <tspan fill="#34d399">1</tspan>
              </text>

              <text x="34" y="128" fill="#94a3b8" font-size="8.5">Reads stock for product 1 at warehouse 1 → prints "54 units in stock"</text>
            </g>
          ` : `
            <!-- Cracked /bin/sh Box split into Process 1 + Process 2 -->
            <g transform="translate(16, 132)">
              <!-- Left Cracked Half of /bin/sh -->
              <path d="M 10 0 L 248 0 L 242 28 L 252 56 L 240 86 L 252 116 L 242 144 L 248 168 L 10 168 Q 0 168 0 158 L 0 10 Q 0 0 10 0 Z"
                    fill="#0b1120" stroke="#06b6d4" stroke-width="1.5" />
              <text x="14" y="21" fill="#38bdf8" font-size="8.5" font-weight="bold">/bin/sh SPLIT · PART 1</text>

              <!-- Process 1 Box -->
              <rect x="14" y="34" width="220" height="118" rx="7" fill="#0f172a" stroke="#06b6d4" stroke-width="1.4" />
              <text x="26" y="54" fill="#67e8f9" font-size="9" font-weight="bold">Program 1 (PID 3103):</text>
              <text x="26" y="70" fill="#f8fafc" font-size="10.5" font-weight="bold">stockreport.sh</text>
              <rect x="26" y="80" width="196" height="24" rx="4" fill="#020617" stroke="#1e293b" />
              <text x="34" y="96" font-size="8.5">
                <tspan fill="#f8fafc">./stockreport.sh</tspan> <tspan fill="#22d3ee">1</tspan> <tspan fill="#34d399">1</tspan>
              </text>
              <rect x="26" y="112" width="196" height="28" rx="4" fill="#083344" fill-opacity="0.45" stroke="#06b6d4" stroke-width="0.9" />
              <text x="34" y="129" fill="#67e8f9" font-size="8" font-weight="bold">
                ${isSemicolon ? '1st: finishes ("54 units...")' : 'output piped → Program 2'}
              </text>

              <!-- Right Cracked Half of /bin/sh -->
              <path d="M 282 0 L 518 0 Q 528 0 528 10 L 528 158 Q 528 168 518 168 L 282 168 L 276 144 L 286 116 L 274 86 L 286 56 L 276 28 Z"
                    fill="#180810" stroke="#f43f5e" stroke-width="1.7" />
              <text x="296" y="21" fill="#fb7185" font-size="8.5" font-weight="bold">/bin/sh SPLIT · PART 2</text>

              <!-- Process 2 Box -->
              <rect x="294" y="34" width="220" height="118" rx="7" fill="#2d0a16" stroke="#f43f5e" stroke-width="1.6" />
              <text x="306" y="54" fill="#fda4af" font-size="9" font-weight="bold">Program 2 (PID 3104):</text>
              <text x="306" y="71" fill="#ffffff" font-size="11.5" font-weight="bold">whoami</text>
              <rect x="306" y="80" width="196" height="24" rx="4" fill="#020617" stroke="#f43f5e" stroke-width="0.9" />
              <text x="314" y="96" fill="#fda4af" font-size="8.5" font-weight="bold">
                ${isSemicolon ? 'Runs right after PID 3103' : 'Pipe connected &amp; runs whoami'}
              </text>
              <rect x="306" y="112" width="196" height="28" rx="4" fill="#4c0519" stroke="#fb7185" stroke-width="1" />
              <text x="314" y="129" fill="#ffffff" font-size="8.5" font-weight="bold">
                output (stdout): "peter-lab"
              </text>

              <!-- Cross-Crack Execution Link (THEN / PIPE |) -->
              <line x1="234" y1="92" x2="292" y2="92" stroke="#f43f5e" stroke-width="2.2" marker-end="url(#ci-arr-rose)" />
              <rect x="242" y="68" width="44" height="16" rx="4" fill="#4c0519" stroke="#fb7185" stroke-width="1" />
              <text x="264" y="79" text-anchor="middle" fill="#fda4af" font-size="7.5" font-weight="bold">
                ${isSemicolon ? 'THEN' : 'PIPE |'}
              </text>
            </g>

            <!-- Flowing Exploit Particle across Process 1 -> Process 2 -> HTTP Response -->
            <circle r="4" fill="#fb7185">
              <animateMotion dur="2.6s" repeatCount="indefinite" path="M 140 224 L 280 224 L 420 224 L 574 216" />
            </circle>
          `}

          <!-- Stream Arrow: /bin/sh Execution -> HTTP Response -->
          <line x1="544" y1="216" x2="574" y2="216" stroke="${isNormal ? '#10b981' : '#f43f5e'}" stroke-width="2.2" marker-end="url(#${isNormal ? 'ci-arr-green' : 'ci-arr-rose'})" />

          <!-- 4. HTTP RESPONSE CARD (Bottom Right) -->
          <g transform="translate(578, 132)">
            <rect x="0" y="0" width="166" height="168" rx="10" fill="${isNormal ? '#052e16' : '#2d0a16'}" fill-opacity="0.4" stroke="${isNormal ? '#10b981' : '#f43f5e'}" stroke-width="1.6" />
            <text x="14" y="22" fill="${isNormal ? '#34d399' : '#fb7185'}" font-size="9.5" font-weight="bold">HTTP RESPONSE</text>
            <text x="14" y="38" fill="${isNormal ? '#6ee7b7' : '#fda4af'}" font-size="8.5" font-weight="bold">
              ${isNormal ? 'HTTP 200 OK' : 'HTTP 200 OK (HIJACKED)'}
            </text>

            <rect x="14" y="50" width="138" height="76" rx="6" fill="#020617" stroke="${isNormal ? '#10b981' : '#f43f5e'}" stroke-width="1.1" />
            ${isNormal ? `
              <text x="22" y="68" fill="#64748b" font-size="7.5">Returned output (stdout):</text>
              <text x="22" y="92" fill="#6ee7b7" font-size="10" font-weight="bold">"54 units in stock"</text>
              <text x="22" y="114" fill="#34d399" font-size="7.5">Expected warehouse data</text>
            ` : `
              <text x="22" y="66" fill="#64748b" font-size="7.5">Returned output (stdout):</text>
              ${isSemicolon ? `
                <text x="22" y="81" fill="#94a3b8" font-size="7.5">54 units in stock</text>
                <text x="22" y="100" fill="#fda4af" font-size="11.5" font-weight="bold">"peter-lab"</text>
              ` : `
                <text x="22" y="94" fill="#fda4af" font-size="12" font-weight="bold">"peter-lab"</text>
              `}
              <text x="22" y="117" fill="#fb7185" font-size="7.2" font-weight="bold">⚠ Server OS user leaked!</text>
            `}

            <text x="14" y="149" fill="${isNormal ? '#34d399' : '#fb7185'}" font-size="8" font-weight="bold">
              ${isNormal ? '✓ Safe Single Execution' : isSemicolon ? '⚠ 2 Commands Executed' : '⚠ Pipe Output Hijacked'}
            </text>
          </g>
        </svg>
      </div>

      <div class="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span class="${isNormal ? 'text-emerald-400' : 'text-rose-400'}">
          ${footerSummary}
        </span>
        <span class="text-slate-500">Shell Tokenizer & Process Visualizer</span>
      </div>
    `;

        this.container.querySelectorAll('button[data-mode]').forEach((btn) => {
            btn.onclick = () => this.setMode(btn.getAttribute('data-mode'));
        });
    }

    setMode(newMode) {
        this.mode = this._normalizeMode(newMode);
        this.render();
    }
}
