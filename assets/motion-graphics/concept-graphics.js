/**
 * PSA Companion - Motion Graphics Engine
 * Pure Client-Side Interactive SVG & SMIL Animated Vector Graphics
 * 
 * Includes:
 * 1. WhatIsPathTraversalGraphic: HTTP browser request vs directory escape
 * 2. RootCeilingGraphic: POSIX inode /.. root ceiling clamp invariant
 * 3. FilterBypassGraphic: Single-pass strip (....//) & double URL decode (%252e)
 * 4. CanonicalGatekeeperGraphic: realpath() resolution and prefix boundary verification
 * 5. SimulatorGuideLegendGraphic: Visual guide & architectural schematic for Section 3
 */

/**
 * 1. Concept 1 Graphic: What is Path Traversal?
 */
export class WhatIsPathTraversalGraphic {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
        this.mode = 'traversal'; // 'safe' | 'traversal'
    }

    render() {
        if (!this.container) this.container = document.getElementById(this.containerId);
        if (!this.container) return;

        const isSafe = this.mode === 'safe';

        this.container.innerHTML = `
        <div class="space-y-3">
            <!-- Mode Switcher Header -->
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <span class="w-2.5 h-2.5 rounded-full ${isSafe ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}"></span>
                    <span class="text-xs font-mono font-bold ${isSafe ? 'text-emerald-300' : 'text-rose-300'}">
                        ${isSafe ? 'MODE: BENIGN ASSET RETRIEVAL (CONFINED)' : 'MODE: ARBITRARY FILE READ VIA TRAVERSAL ESCAPE'}
                    </span>
                </div>
                <div class="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800" role="group">
                    <button type="button" data-pt-mode="safe" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-all ${isSafe ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40 shadow-sm' : 'text-slate-400 hover:text-slate-200'}">
                        Benign Query (?filename=218.png)
                    </button>
                    <button type="button" data-pt-mode="traversal" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-all ${!isSafe ? 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40 shadow-sm' : 'text-slate-400 hover:text-slate-200'}">
                        Traversal Payload (?filename=../../../etc/passwd)
                    </button>
                </div>
            </div>

            <!-- SVG Vector Animation Canvas -->
            <div class="rounded-xl bg-slate-950/90 border border-slate-800 p-3 sm:p-4 overflow-hidden relative">
                <svg viewBox="0 0 760 300" class="w-full h-auto select-none font-mono" role="img" aria-label="What is Path Traversal vector diagram">
                    <defs>
                        <!-- Glow filters -->
                        <filter id="glow-green" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="3" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                        <filter id="glow-rose" x="-20%" y="-20%" width="140%" height="140%">
                            <feGaussianBlur stdDeviation="3" result="blur" />
                            <feComposite in="SourceGraphic" in2="blur" operator="over" />
                        </filter>
                        <!-- Markers -->
                        <marker id="arr-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#06b6d4" />
                        </marker>
                        <marker id="arr-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
                        </marker>
                        <marker id="arr-rose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
                        </marker>
                    </defs>

                    <!-- GRID ACCENT -->
                    <pattern id="grid-dots" x="0" y="0" width="20" height="20" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" fill="#1e293b" opacity="0.6" />
                    </pattern>
                    <rect width="760" height="300" fill="url(#grid-dots)" />

                    <!-- PANEL 1: WEB BROWSER / CLIENT (Left) -->
                    <g transform="translate(15, 20)">
                        <rect x="0" y="0" width="190" height="255" rx="8" fill="#0b1120" stroke="#1e293b" stroke-width="1.2" />
                        <!-- Browser Header -->
                        <rect x="0" y="0" width="190" height="26" rx="8" fill="#0f172a" />
                        <circle cx="14" cy="13" r="3.5" fill="#f43f5e" />
                        <circle cx="26" cy="13" r="3.5" fill="#f59e0b" />
                        <circle cx="38" cy="13" r="3.5" fill="#10b981" />
                        <text x="54" y="17" fill="#64748b" font-size="8">Client Web Browser</text>

                        <!-- Address Bar -->
                        <rect x="10" y="34" width="170" height="22" rx="4" fill="#030712" stroke="#334155" />
                        <text x="16" y="48" fill="#94a3b8" font-size="7.5">victim-shop.com</text>

                        <!-- Request Envelope -->
                        <rect x="10" y="65" width="170" height="85" rx="5" fill="#030712" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-width="1" />
                        <text x="18" y="80" fill="#38bdf8" font-size="8" font-weight="bold">HTTP GET REQUEST</text>
                        <text x="18" y="96" fill="#94a3b8" font-size="7.5">GET /image?filename=</text>
                        <rect x="16" y="102" width="158" height="20" rx="3" fill="#0f172a" />
                        <text x="22" y="116" fill="${isSafe ? '#34d399' : '#fda4af'}" font-size="8" font-weight="bold">
                            ${isSafe ? '218.png' : '../../../etc/passwd'}
                        </text>
                        <text x="18" y="140" fill="#64748b" font-size="7">Host: victim-shop.com</text>

                        <!-- Response Preview Box -->
                        <rect x="10" y="160" width="170" height="85" rx="5" fill="#030712" stroke="#1e293b" />
                        <text x="18" y="176" fill="#64748b" font-size="7.5" font-weight="bold">BROWSER RESPONSE SINK</text>
                        ${isSafe ? `
                            <rect x="18" y="184" width="50" height="50" rx="4" fill="#052e16" stroke="#10b981" />
                            <text x="27" y="213" font-size="20">🖼️</text>
                            <text x="76" y="200" fill="#34d399" font-size="8" font-weight="bold">HTTP 200 OK</text>
                            <text x="76" y="212" fill="#64748b" font-size="7">image/png (4.2 KB)</text>
                            <text x="76" y="224" fill="#10b981" font-size="7">✓ Safe Rendering</text>
                        ` : `
                            <rect x="18" y="184" width="154" height="52" rx="4" fill="#1c0a10" stroke="#f43f5e" stroke-width="0.8" />
                            <text x="24" y="197" fill="#fb7185" font-size="7.5" font-weight="bold">HTTP 200 OK (LEAKED!)</text>
                            <text x="24" y="210" fill="#fda4af" font-size="7">root:x:0:0:root:/root:/bin/bash</text>
                            <text x="24" y="222" fill="#fda4af" font-size="7">daemon:x:1:1:daemon:/usr/sbin</text>
                            <text x="24" y="232" fill="#f43f5e" font-size="6.5">⚠️ Arbitrary system file exfiltrated</text>
                        `}
                    </g>

                    <!-- CONNECTORS & TRAVELING REQUEST PACKET -->
                    <path d="M 205 110 L 235 110" fill="none" stroke="#06b6d4" stroke-width="1.8" stroke-dasharray="3 3" marker-end="url(#arr-cyan)" />
                    <circle r="4" fill="#06b6d4">
                        <animateMotion dur="1.8s" repeatCount="indefinite" path="M 205 110 L 235 110" />
                    </circle>

                    <!-- PANEL 2: WEB APPLICATION PROCESS (Middle) -->
                    <g transform="translate(240, 20)">
                        <rect x="0" y="0" width="180" height="255" rx="8" fill="#0b1120" stroke="#1e293b" stroke-width="1.2" />
                        <rect x="0" y="0" width="180" height="26" rx="8" fill="#0f172a" />
                        <text x="12" y="17" fill="#38bdf8" font-size="8.5" font-weight="bold">Web Server & Backend App</text>

                        <!-- Code Sandbox Snippet -->
                        <rect x="10" y="34" width="160" height="52" rx="4" fill="#030712" stroke="#1e293b" />
                        <text x="16" y="47" fill="#64748b" font-size="7">NAIVE STRING CONCAT SINK:</text>
                        <text x="16" y="60" fill="#f59e0b" font-size="7.5">base = "/var/www/images/"</text>
                        <text x="16" y="73" fill="#cbd5e1" font-size="7.5">path = base + filename</text>

                        <!-- Resolved Concatenation Box -->
                        <rect x="10" y="94" width="160" height="58" rx="4" fill="#030712" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-width="1" />
                        <text x="16" y="108" fill="#64748b" font-size="7">SYNTACTIC CONCAT BUFFER:</text>
                        <text x="16" y="122" fill="${isSafe ? '#34d399' : '#fb7185'}" font-size="7" font-weight="bold">
                            ${isSafe ? '/var/www/images/218.png' : '/var/www/images/../../../etc/passwd'}
                        </text>
                        <text x="16" y="142" fill="#94a3b8" font-size="6.5">
                            ${isSafe ? 'String targets confined folder' : 'App forwards .. tokens to OS kernel!'}
                        </text>

                        <!-- Kernel File Open Syscall Box -->
                        <rect x="10" y="160" width="160" height="85" rx="4" fill="#0f172a" stroke="#334155" />
                        <text x="16" y="175" fill="#e2e8f0" font-size="7.5" font-weight="bold">KERNEL SYSCALL: open()</text>
                        <text x="16" y="190" fill="#64748b" font-size="7">VFS resolves directory dots:</text>
                        <text x="16" y="206" fill="${isSafe ? '#34d399' : '#fb7185'}" font-size="7.5" font-weight="bold">
                            ${isSafe ? 'FD 3 -> inode 1092 (/images/218.png)' : 'FD 3 -> inode 184 (/etc/passwd)'}
                        </text>
                        <text x="16" y="224" fill="${isSafe ? '#10b981' : '#f43f5e'}" font-size="7">
                            ${isSafe ? '✓ Status: 200 File Streamed' : '🚨 Boundary Perforated!'}
                        </text>
                    </g>

                    <!-- CONNECTORS FROM APP TO VFS -->
                    <path d="M 420 120 L 445 120" fill="none" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-width="1.8" stroke-dasharray="3 3" marker-end="${isSafe ? 'url(#arr-green)' : 'url(#arr-rose)'}" />

                    <!-- PANEL 3: OPERATING SYSTEM VFS & INODES (Right) -->
                    <g transform="translate(450, 20)">
                        <rect x="0" y="0" width="295" height="255" rx="8" fill="#030712" stroke="#1e293b" stroke-width="1.2" />
                        <rect x="0" y="0" width="295" height="26" rx="8" fill="#090d16" />
                        <text x="14" y="17" fill="#94a3b8" font-size="8.5" font-weight="bold">Operating System Virtual Filesystem (VFS)</text>

                        <!-- Root Level (Inode #2) -->
                        <rect x="12" y="34" width="270" height="42" rx="4" fill="${!isSafe ? '#240a14' : '#090d16'}" stroke="${!isSafe ? '#f43f5e' : '#1e293b'}" stroke-width="${!isSafe ? '1.5' : '1'}" />
                        <text x="22" y="50" fill="${!isSafe ? '#fda4af' : '#94a3b8'}" font-size="8" font-weight="bold">
                            / (System Root Inode)
                        </text>
                        <!-- Sensitive /etc/passwd file inside root -->
                        <rect x="140" y="40" width="134" height="28" rx="3" fill="#0b1120" stroke="${!isSafe ? '#f43f5e' : '#334155'}" />
                        <text x="148" y="58" fill="${!isSafe ? '#f43f5e' : '#64748b'}" font-size="8" font-weight="bold">
                            🔑 /etc/passwd
                        </text>

                        <!-- Intermediate Level: /var -->
                        <rect x="24" y="82" width="258" height="28" rx="4" fill="#090d16" stroke="#1e293b" />
                        <text x="34" y="100" fill="#cbd5e1" font-size="8">📁 /var</text>
                        <text x="220" y="100" fill="#64748b" font-size="7">inode 1042</text>

                        <!-- Intermediate Level: /var/www -->
                        <rect x="36" y="116" width="246" height="28" rx="4" fill="#090d16" stroke="#1e293b" />
                        <text x="46" y="134" fill="#cbd5e1" font-size="8">📁 /var/www</text>
                        <text x="220" y="134" fill="#64748b" font-size="7">inode 1049</text>

                        <!-- CONFINED SANDBOX BOUNDARY: /var/www/images/ -->
                        <rect x="48" y="150" width="234" height="95" rx="6" fill="${isSafe ? '#052e16' : '#140c0c'}" fill-opacity="${isSafe ? '0.45' : '0.2'}" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-dasharray="${isSafe ? 'none' : '4 3'}" stroke-width="${isSafe ? '1.8' : '1.2'}" />
                        <text x="58" y="167" fill="${isSafe ? '#34d399' : '#fb7185'}" font-size="8" font-weight="bold">
                            🛡️ CONFINEMENT ZONE: /var/www/images/
                        </text>

                        <!-- Benign Target File: 218.png -->
                        <rect x="60" y="176" width="210" height="32" rx="4" fill="#0b1120" stroke="${isSafe ? '#10b981' : '#334155'}" stroke-width="${isSafe ? '1.5' : '1'}" />
                        <text x="70" y="196" fill="${isSafe ? '#6ee7b7' : '#64748b'}" font-size="8" font-weight="bold">
                            🖼️ 218.png (Permitted Asset)
                        </text>
                        <text x="215" y="196" fill="${isSafe ? '#34d399' : '#64748b'}" font-size="7">
                            ${isSafe ? '✓ IN-BOUNDS' : 'Idle'}
                        </text>

                        <text x="58" y="232" fill="#64748b" font-size="7">
                            ${isSafe ? 'Filesystem access strictly localized' : '⚠️ Application failed to enforce boundary check'}
                        </text>
                    </g>

                    <!-- TRAJECTORY PATHWAYS -->
                    ${isSafe ? `
                        <!-- Safe Path: App directly reads 218.png inside images -->
                        <path d="M 420 120 C 440 120, 470 212, 510 212" fill="none" stroke="#10b981" stroke-width="2.2" stroke-dasharray="4 3" marker-end="url(#arr-green)" />
                        <circle r="4.5" fill="#34d399" filter="url(#glow-green)">
                            <animateMotion dur="2s" repeatCount="indefinite" path="M 420 120 C 440 120, 470 212, 510 212" />
                        </circle>
                    ` : `
                        <!-- Traversal Exploit Path: Climbs out of /images, through /www, /var, to root /etc/passwd -->
                        <path d="M 420 120 C 440 120, 465 210, 490 210 C 500 170, 480 135, 495 130 C 505 100, 485 90, 500 85 C 510 55, 540 60, 590 60" fill="none" stroke="#f43f5e" stroke-width="2.4" stroke-dasharray="5 3" marker-end="url(#arr-rose)" />
                        <circle r="5" fill="#fb7185" filter="url(#glow-rose)">
                            <animateMotion dur="2.4s" repeatCount="indefinite" path="M 420 120 C 440 120, 465 210, 490 210 C 500 170, 480 135, 495 130 C 505 100, 485 90, 500 85 C 510 55, 540 60, 590 60" />
                        </circle>

                        <!-- Stepping Badges -->
                        <rect x="445" y="172" width="46" height="16" rx="3" fill="#1e1b2e" stroke="#f43f5e" stroke-width="0.8" />
                        <text x="450" y="183" fill="#fda4af" font-size="6.5">1. [..] step</text>

                        <rect x="445" y="118" width="46" height="16" rx="3" fill="#1e1b2e" stroke="#f43f5e" stroke-width="0.8" />
                        <text x="450" y="129" fill="#fda4af" font-size="6.5">2. [..] step</text>

                        <rect x="445" y="78" width="46" height="16" rx="3" fill="#f43f5e" stroke="#f43f5e" stroke-width="0.8" />
                        <text x="448" y="89" fill="#020617" font-size="6.5" font-weight="bold">3. [..] ESCAPE</text>
                    `}
                </svg>
            </div>

            <!-- Descriptive Caption -->
            <div class="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono flex items-start gap-2.5">
                <span class="${isSafe ? 'text-emerald-400' : 'text-rose-400'} font-bold">
                    ${isSafe ? '🟢 Safe Resolution:' : '🔴 Exploit Trajectory:'}
                </span>
                <span class="text-slate-300">
                    ${isSafe
                        ? 'When benign input "218.png" is provided, the resulting path stays strictly confined inside the intended directory (/var/www/images/). The OS returns the requested image resource with zero privilege violation.'
                        : 'By prepending "../../../", each token commands the operating system kernel to step up to the parent directory: /images → /www → /var → / (root). The application blindly serves /etc/passwd across the network.'
                    }
                </span>
            </div>
        </div>
        `;

        // Event Listeners
        const safeBtn = this.container.querySelector('button[data-pt-mode="safe"]');
        const travBtn = this.container.querySelector('button[data-pt-mode="traversal"]');
        if (safeBtn) safeBtn.onclick = () => { this.mode = 'safe'; this.render(); };
        if (travBtn) travBtn.onclick = () => { this.mode = 'traversal'; this.render(); };
    }
}

/**
 * 2. Concept 2 Graphic: The Parent Directory (..) and Root Ceiling Invariant
 */
export class RootCeilingGraphic {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
        this.stepCount = 6; // Demonstrates 6 traversal steps
    }

    render() {
        if (!this.container) this.container = document.getElementById(this.containerId);
        if (!this.container) return;

        this.container.innerHTML = `
        <div class="space-y-3">
            <div class="flex items-center justify-between text-xs font-mono">
                <span class="text-emerald-400 font-bold flex items-center gap-1.5">
                    <span>⚓ POSIX INVARIANT: /.. == /</span>
                </span>
                <span class="text-slate-400 text-[11px]">The Operating System "Root Ceiling" Principle</span>
            </div>

            <div class="rounded-xl bg-slate-950 border border-slate-800 p-3 sm:p-4 overflow-hidden relative">
                <svg viewBox="0 0 760 300" class="w-full h-auto select-none font-mono" role="img" aria-label="Root Ceiling Invariant Motion Graphic">
                    <defs>
                        <linearGradient id="root-metal-barrier" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stop-color="#1e1b4b" />
                            <stop offset="50%" stop-color="#3b0764" />
                            <stop offset="100%" stop-color="#1e1b4b" />
                        </linearGradient>
                        <pattern id="hazard-stripes" width="20" height="20" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
                            <line x1="0" y1="0" x2="0" y2="20" stroke="#f59e0b" stroke-width="5" opacity="0.4" />
                        </pattern>
                        <marker id="arr-bounce" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#ec4899" />
                        </marker>
                    </defs>

                    <!-- ROBUST STEEL ROOT CEILING BARRIER -->
                    <g transform="translate(40, 20)">
                        <rect x="0" y="0" width="680" height="34" rx="6" fill="url(#root-metal-barrier)" stroke="#a855f7" stroke-width="1.8" />
                        <rect x="0" y="0" width="680" height="34" rx="6" fill="url(#hazard-stripes)" />
                        
                        <text x="20" y="22" fill="#f8fafc" font-size="11" font-weight="bold">
                            🛡️ IMPENETRABLE ROOT CEILING: / (Inode #2, parent inode points to itself!)
                        </text>
                        <rect x="490" y="6" width="175" height="22" rx="4" fill="#0f172a" stroke="#a855f7" />
                        <text x="502" y="21" fill="#e9d5ff" font-size="8.5" font-weight="bold">
                            cd /.. ➔ STILL / (NO ESCAPE)
                        </text>
                    </g>

                    <!-- DIRECTORY HIERARCHY LADDER -->
                    <!-- Level 0: System Root Children -->
                    <g transform="translate(60, 68)">
                        <rect x="0" y="0" width="640" height="36" rx="5" fill="#1e1022" stroke="#f43f5e" stroke-width="1.2" />
                        <text x="16" y="22" fill="#fb7185" font-size="9" font-weight="bold">/ (System Root)</text>
                        
                        <rect x="180" y="6" width="150" height="24" rx="3" fill="#0b1120" stroke="#f43f5e" />
                        <text x="190" y="21" fill="#fda4af" font-size="8.5" font-weight="bold">🔑 /etc/passwd</text>

                        <rect x="345" y="6" width="120" height="24" rx="3" fill="#090d16" stroke="#334155" />
                        <text x="355" y="21" fill="#94a3b8" font-size="8">📁 /bin</text>

                        <rect x="480" y="6" width="120" height="24" rx="3" fill="#090d16" stroke="#334155" />
                        <text x="490" y="21" fill="#94a3b8" font-size="8">📁 /home</text>
                    </g>

                    <!-- Level 1: /var -->
                    <g transform="translate(100, 116)">
                        <rect x="0" y="0" width="600" height="36" rx="5" fill="#0f172a" stroke="#1e293b" />
                        <text x="16" y="22" fill="#cbd5e1" font-size="9" font-weight="bold">📁 /var</text>
                        <text x="80" y="22" fill="#64748b" font-size="8">System Variable Data (inode 1042)</text>
                    </g>

                    <!-- Level 2: /var/www -->
                    <g transform="translate(140, 164)">
                        <rect x="0" y="0" width="560" height="36" rx="5" fill="#0f172a" stroke="#1e293b" />
                        <text x="16" y="22" fill="#cbd5e1" font-size="9" font-weight="bold">📁 /var/www</text>
                        <text x="110" y="22" fill="#64748b" font-size="8">Web Application Files (inode 1049)</text>
                    </g>

                    <!-- Level 3: /var/www/images (SANDBOX STARTING BASE) -->
                    <g transform="translate(180, 212)">
                        <rect x="0" y="0" width="520" height="44" rx="6" fill="#052e16" fill-opacity="0.5" stroke="#10b981" stroke-width="1.6" />
                        <text x="16" y="26" fill="#34d399" font-size="9.5" font-weight="bold">📁 /var/www/images/ (SANDBOX BASE)</text>
                        
                        <rect x="290" y="9" width="100" height="26" rx="3" fill="#020617" stroke="#10b981" />
                        <text x="302" y="25" fill="#6ee7b7" font-size="8">🖼️ 218.png</text>

                        <rect x="400" y="9" width="105" height="26" rx="3" fill="#020617" stroke="#334155" />
                        <text x="412" y="25" fill="#64748b" font-size="8">Starting Point</text>
                    </g>

                    <!-- ANIMATED TRAVERSAL CLIMBER VECTOR -->
                    <!-- Path steps up from Level 3 -> Level 2 -> Level 1 -> Root -> Ceiling Bounces -> /etc/passwd -->
                    <path d="M 210 234 L 170 182 L 130 134 L 90 86 L 90 40 L 110 50 L 110 40 L 250 80" fill="none" stroke="#f43f5e" stroke-width="2.5" stroke-dasharray="6 4" marker-end="url(#arr-bounce)" />

                    <!-- Animated Climbing Orb -->
                    <circle r="6" fill="#ec4899">
                        <animateMotion dur="4s" repeatCount="indefinite" path="M 210 234 L 170 182 L 130 134 L 90 86 L 90 40 L 110 50 L 110 40 L 250 80" />
                    </circle>

                    <!-- Traversal Steps Callouts -->
                    <g transform="translate(15, 230)">
                        <circle cx="0" cy="0" r="10" fill="#1e293b" stroke="#38bdf8" />
                        <text x="-4" y="3" fill="#38bdf8" font-size="8" font-weight="bold">0</text>
                    </g>
                    <g transform="translate(145, 180)">
                        <rect x="0" y="0" width="60" height="18" rx="3" fill="#1e1b2e" stroke="#f43f5e" />
                        <text x="6" y="12" fill="#fda4af" font-size="7.5">1. [..] /www</text>
                    </g>
                    <g transform="translate(105, 132)">
                        <rect x="0" y="0" width="60" height="18" rx="3" fill="#1e1b2e" stroke="#f43f5e" />
                        <text x="6" y="12" fill="#fda4af" font-size="7.5">2. [..] /var</text>
                    </g>
                    <g transform="translate(65, 84)">
                        <rect x="0" y="0" width="60" height="18" rx="3" fill="#f43f5e" />
                        <text x="6" y="12" fill="#020617" font-size="7.5" font-weight="bold">3. [..] ROOT</text>
                    </g>
                    <!-- Surplus Bounces Callout -->
                    <g transform="translate(85, 30)">
                        <rect x="0" y="0" width="130" height="20" rx="3" fill="#ec4899" />
                        <text x="8" y="13" fill="#020617" font-size="7.5" font-weight="bold">4 & 5. [..] CLAMP TO /</text>
                    </g>

                    <!-- Explanatory Inset Banner -->
                    <g transform="translate(40, 268)">
                        <rect x="0" y="0" width="680" height="24" rx="4" fill="#0f172a" stroke="#334155" />
                        <text x="12" y="16" fill="#fde68a" font-size="8">
                            💡 SURPLUS ADVANTAGE: Attacker injects 10x "../". Steps 1-3 reach root. Steps 4-10 clamp at root. The path resolves safely to /etc/passwd without crashing!
                        </text>
                    </g>
                </svg>
            </div>

            <p class="text-xs text-slate-300 leading-relaxed font-sans">
                In Unix filesystems, the root directory's inode parent pointer (<code class="text-cyan-300">..</code>) points directly back to itself (<code class="text-cyan-300">/.. == /</code>). Therefore, sending surplus traversal sequences (such as <code class="text-rose-400">../../../../../../etc/passwd</code>) safely halts at the root ceiling without throwing out-of-bounds filesystem errors, allowing attackers to reliably succeed without guessing exact directory nesting depth.
            </p>
        </div>
        `;
    }
}

/**
 * 3. Concept 3 Graphic: Filter Bypass Mechanics
 * Visualizes Single-Pass Stripping (....//) & Double URL Decoding (%252e)
 */
export class FilterBypassGraphic {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
        this.technique = 'strip'; // 'strip' | 'double_decode'
    }

    render() {
        if (!this.container) this.container = document.getElementById(this.containerId);
        if (!this.container) return;

        const isStrip = this.technique === 'strip';

        this.container.innerHTML = `
        <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                    <span class="text-xs font-mono font-bold text-amber-300">
                        ${isStrip ? 'EVASION 1: SINGLE-PASS STRIP COLLAPSE (....//)' : 'EVASION 2: MULTI-TIER DOUBLE URL DECODE (%252e)'}
                    </span>
                </div>
                <div class="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800" role="group">
                    <button type="button" data-bypass-mode="strip" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-all ${isStrip ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40' : 'text-slate-400 hover:text-slate-200'}">
                        Single-Pass Strip (....//)
                    </button>
                    <button type="button" data-bypass-mode="double_decode" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-all ${!isStrip ? 'bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40' : 'text-slate-400 hover:text-slate-200'}">
                        Double URL Decode (%252e)
                    </button>
                </div>
            </div>

            <div class="rounded-xl bg-slate-950 border border-slate-800 p-3 sm:p-4 overflow-hidden relative">
                <svg viewBox="0 0 760 270" class="w-full h-auto select-none font-mono" role="img" aria-label="Filter Bypass Mechanics Motion Graphic">
                    <defs>
                        <marker id="arr-amb" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f59e0b" />
                        </marker>
                    </defs>

                    ${isStrip ? `
                        <!-- MODE A: SINGLE PASS STRIPPING MECHANISM (....//) -->
                        <!-- Stage 1: Raw Attacker Injected String -->
                        <g transform="translate(30, 25)">
                            <rect x="0" y="0" width="200" height="190" rx="8" fill="#0b1120" stroke="#1e293b" />
                            <text x="14" y="24" fill="#38bdf8" font-size="8.5" font-weight="bold">STAGE 1: ATTACK INPUT</text>
                            
                            <rect x="12" y="38" width="176" height="42" rx="4" fill="#020617" stroke="#334155" />
                            <text x="20" y="58" fill="#fde68a" font-size="11" font-weight="bold">....//....//etc/passwd</text>
                            <text x="20" y="72" fill="#64748b" font-size="7">Nested non-standard tokens</text>

                            <!-- Breakdown of characters -->
                            <rect x="12" y="90" width="176" height="85" rx="4" fill="#0f172a" />
                            <text x="20" y="108" fill="#cbd5e1" font-size="8">Character Dissection:</text>
                            <text x="20" y="126" fill="#38bdf8" font-size="9">. <tspan fill="#f43f5e" font-weight="bold">[ . . / ]</tspan> . /</text>
                            <text x="20" y="146" fill="#94a3b8" font-size="7">Inner sequence: "../"</text>
                            <text x="20" y="160" fill="#94a3b8" font-size="7">Outer remnants: "." and "./"</text>
                        </g>

                        <!-- Connector 1 -> 2 -->
                        <path d="M 235 120 L 265 120" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="3 3" marker-end="url(#arr-amb)" />

                        <!-- Stage 2: Flawed Sanitizer Execution -->
                        <g transform="translate(275, 25)">
                            <rect x="0" y="0" width="210" height="190" rx="8" fill="#0b1120" stroke="#f59e0b" stroke-width="1.2" />
                            <text x="14" y="24" fill="#f59e0b" font-size="8.5" font-weight="bold">STAGE 2: NATIVE STRIP SINK</text>
                            
                            <rect x="12" y="36" width="186" height="40" rx="4" fill="#020617" />
                            <text x="18" y="52" fill="#94a3b8" font-size="7.5">input.replace("../", "")</text>
                            <text x="18" y="66" fill="#f43f5e" font-size="7">Single non-recursive pass!</text>

                            <!-- Animated Dissolving Middle Segment -->
                            <g transform="translate(12, 88)">
                                <rect x="0" y="0" width="186" height="85" rx="4" fill="#180f08" stroke="#f59e0b" stroke-dasharray="3 2" />
                                <text x="14" y="22" fill="#cbd5e1" font-size="8">Scanning string left-to-right:</text>
                                
                                <text x="14" y="44" fill="#38bdf8" font-size="11">.</text>
                                <text x="26" y="44" fill="#f43f5e" font-size="11" font-weight="bold">
                                    [../]
                                    <!-- Animated strike-through / dissolve -->
                                    <animate attributeName="opacity" values="1;0.1;1" dur="2s" repeatCount="indefinite" />
                                </text>
                                <text x="64" y="44" fill="#38bdf8" font-size="11">./</text>

                                <text x="14" y="66" fill="#ef4444" font-size="7.5">✂️ [../] deleted once!</text>
                            </g>
                        </g>

                        <!-- Connector 2 -> 3 -->
                        <path d="M 490 120 L 520 120" fill="none" stroke="#f43f5e" stroke-width="1.8" stroke-dasharray="3 3" marker-end="url(#arr-amb)" />

                        <!-- Stage 3: Weaponized Collapse -->
                        <g transform="translate(530, 25)">
                            <rect x="0" y="0" width="200" height="190" rx="8" fill="#1c0a10" stroke="#f43f5e" stroke-width="1.4" />
                            <text x="14" y="24" fill="#fb7185" font-size="8.5" font-weight="bold">STAGE 3: COLLAPSED EXPLOIT</text>
                            
                            <rect x="12" y="38" width="176" height="50" rx="4" fill="#020617" stroke="#f43f5e" />
                            <text x="18" y="56" fill="#94a3b8" font-size="7">Outer remnants fuse together:</text>
                            <text x="18" y="74" fill="#f43f5e" font-size="12" font-weight="bold">
                                "." + "./" ➔ "../"
                            </text>

                            <rect x="12" y="98" width="176" height="78" rx="4" fill="#0f172a" />
                            <text x="18" y="116" fill="#cbd5e1" font-size="7.5">FINAL RESOLVED TARGET:</text>
                            <text x="18" y="132" fill="#fda4af" font-size="8.5" font-weight="bold">
                                /etc/passwd
                            </text>
                            <text x="18" y="152" fill="#f43f5e" font-size="7">
                                🚨 Traversal successfully executed!
                            </text>
                        </g>
                    ` : `
                        <!-- MODE B: DOUBLE URL ENCODING PIPELINE -->
                        <!-- Stage 1: Multi-Encoded Parameter Ingress -->
                        <g transform="translate(20, 25)">
                            <rect x="0" y="0" width="210" height="190" rx="8" fill="#0b1120" stroke="#1e293b" />
                            <text x="14" y="24" fill="#38bdf8" font-size="8.5" font-weight="bold">1. INGRESS: DOUBLE ENCODED</text>
                            
                            <rect x="12" y="38" width="186" height="44" rx="4" fill="#020617" stroke="#334155" />
                            <text x="18" y="58" fill="#fde68a" font-size="9" font-weight="bold">%252e%252e%252f</text>
                            <text x="18" y="72" fill="#64748b" font-size="7">%25 is the hex encoding of "%"</text>

                            <rect x="12" y="92" width="186" height="85" rx="4" fill="#0f172a" />
                            <text x="18" y="110" fill="#cbd5e1" font-size="7.5">Attacker Intent:</text>
                            <text x="18" y="125" fill="#94a3b8" font-size="7">Hide "." (%2e) and "/" (%2f)</text>
                            <text x="18" y="140" fill="#94a3b8" font-size="7">behind a secondary "%25" wrap</text>
                            <text x="18" y="158" fill="#38bdf8" font-size="7">Target: "../" parent directory</text>
                        </g>

                        <!-- Connector 1 -> 2 -->
                        <path d="M 235 120 L 260 120" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-dasharray="3 3" marker-end="url(#arr-amb)" />

                        <!-- Stage 2: Reverse Proxy / WAF Inspection -->
                        <g transform="translate(270, 25)">
                            <rect x="0" y="0" width="220" height="190" rx="8" fill="#0b1120" stroke="#10b981" stroke-width="1.2" />
                            <text x="14" y="24" fill="#34d399" font-size="8.5" font-weight="bold">2. WAF / PROXY DECODE PASS 1</text>
                            
                            <rect x="12" y="38" width="196" height="44" rx="4" fill="#020617" stroke="#10b981" />
                            <text x="18" y="56" fill="#34d399" font-size="7.5">WAF Urldecode Pass 1:</text>
                            <text x="18" y="72" fill="#6ee7b7" font-size="9" font-weight="bold">%25 ➔ "%"  ➔  %2e%2e%2f</text>

                            <rect x="12" y="92" width="196" height="85" rx="4" fill="#052e16" fill-opacity="0.5" stroke="#10b981" />
                            <text x="18" y="112" fill="#34d399" font-size="8" font-weight="bold">WAF SECURITY INSPECTION:</text>
                            <text x="18" y="128" fill="#cbd5e1" font-size="7">Checks for literal "../" pattern?</text>
                            <text x="18" y="144" fill="#6ee7b7" font-size="8" font-weight="bold">✓ No literal "../" found!</text>
                            <text x="18" y="162" fill="#10b981" font-size="7.5">Verdict: Traffic Approved & Forwarded</text>
                        </g>

                        <!-- Connector 2 -> 3 -->
                        <path d="M 495 120 L 520 120" fill="none" stroke="#f43f5e" stroke-width="1.8" stroke-dasharray="3 3" marker-end="url(#arr-amb)" />

                        <!-- Stage 3: Backend Web App Decode Pass 2 -->
                        <g transform="translate(530, 25)">
                            <rect x="0" y="0" width="210" height="190" rx="8" fill="#1c0a10" stroke="#f43f5e" stroke-width="1.4" />
                            <text x="14" y="24" fill="#fb7185" font-size="8.5" font-weight="bold">3. BACKEND DECODE PASS 2</text>
                            
                            <rect x="12" y="38" width="186" height="44" rx="4" fill="#020617" stroke="#f43f5e" />
                            <text x="18" y="56" fill="#fb7185" font-size="7.5">Framework Request.GET:</text>
                            <text x="18" y="72" fill="#fda4af" font-size="9" font-weight="bold">%2e ➔ . , %2f ➔ / ➔ ../</text>

                            <rect x="12" y="92" width="186" height="85" rx="4" fill="#0f172a" />
                            <text x="18" y="110" fill="#f43f5e" font-size="7.5" font-weight="bold">IMPEDANCE MISMATCH:</text>
                            <text x="18" y="126" fill="#fda4af" font-size="7">WAF checked single decode.</text>
                            <text x="18" y="140" fill="#fda4af" font-size="7">App unpacked second decode.</text>
                            <text x="18" y="160" fill="#f43f5e" font-size="7.5" font-weight="bold">🚨 Traversal escapes to /etc/passwd</text>
                        </g>
                    `}

                    <!-- Bottom educational banner -->
                    <g transform="translate(30, 230)">
                        <rect x="0" y="0" width="700" height="26" rx="4" fill="#0f172a" stroke="#334155" />
                        <text x="14" y="17" fill="#fde68a" font-size="8">
                            ${isStrip 
                                ? '🛡️ KEY TAKEAWAY: Stripping "../" once is disastrous. The inner deletion brings the outer characters into contact, reassembling the payload.' 
                                : '🛡️ KEY TAKEAWAY: Layered systems decode inputs at different stages. The WAF inspected %2e%2e%2f, while the app kernel executed ../.'
                            }
                        </text>
                    </g>
                </svg>
            </div>
        </div>
        `;

        // Event Listeners
        const stripBtn = this.container.querySelector('button[data-bypass-mode="strip"]');
        const dblBtn = this.container.querySelector('button[data-bypass-mode="double_decode"]');
        if (stripBtn) stripBtn.onclick = () => { this.technique = 'strip'; this.render(); };
        if (dblBtn) dblBtn.onclick = () => { this.technique = 'double_decode'; this.render(); };
    }
}

/**
 * 4. Concept 4 Graphic: How the Defense Works (The Canonical Path Gatekeeper)
 * Visualizes taking input, resolving absolute canonical path via realpath(),
 * and verifying containment against the green safe base directory boundary.
 */
export class CanonicalGatekeeperGraphic {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
        this.inputMode = 'attack'; // 'safe' | 'attack'
    }

    render() {
        if (!this.container) this.container = document.getElementById(this.containerId);
        if (!this.container) return;

        const isSafe = this.inputMode === 'safe';

        this.container.innerHTML = `
        <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                    <span class="w-2.5 h-2.5 rounded-full ${isSafe ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}"></span>
                    <span class="text-xs font-mono font-bold ${isSafe ? 'text-emerald-300' : 'text-rose-300'}">
                        ${isSafe ? 'DEFENSE SIMULATION: BENIGN INPUT (photo.jpg) ➔ ACCESS GRANTED' : 'DEFENSE SIMULATION: ATTACK PAYLOAD (../../../etc/passwd) ➔ ACCESS DENIED'}
                    </span>
                </div>
                <div class="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800" role="group">
                    <button type="button" data-def-mode="safe" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-all ${isSafe ? 'bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/40' : 'text-slate-400 hover:text-slate-200'}">
                        Test Safe Input ("photo.jpg")
                    </button>
                    <button type="button" data-def-mode="attack" class="px-2.5 py-1 rounded-md text-[11px] font-mono transition-all ${!isSafe ? 'bg-rose-500/20 text-rose-300 font-bold border border-rose-500/40' : 'text-slate-400 hover:text-slate-200'}">
                        Test Exploit ("../../../etc/passwd")
                    </button>
                </div>
            </div>

            <!-- SVG Vector Animation Canvas -->
            <div class="rounded-xl bg-slate-950 border border-slate-800 p-3 sm:p-4 overflow-hidden relative">
                <svg viewBox="0 0 760 310" class="w-full h-auto select-none font-mono" role="img" aria-label="Canonical Path Gatekeeper Motion Graphic">
                    <defs>
                        <marker id="arr-gate-cyan" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#06b6d4" />
                        </marker>
                        <marker id="arr-gate-green" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
                        </marker>
                        <marker id="arr-gate-rose" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                            <path d="M 0 1 L 10 5 L 0 9 z" fill="#f43f5e" />
                        </marker>
                    </defs>

                    <!-- STEP 1: UNTRUSTED USER INPUT (Left) -->
                    <g transform="translate(15, 20)">
                        <rect x="0" y="0" width="165" height="160" rx="8" fill="#0b1120" stroke="#1e293b" />
                        <text x="14" y="24" fill="#38bdf8" font-size="8.5" font-weight="bold">1. UNTRUSTED INPUT</text>
                        
                        <rect x="10" y="36" width="145" height="42" rx="4" fill="#020617" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-width="1.2" />
                        <text x="16" y="52" fill="#94a3b8" font-size="7.5">filename parameter:</text>
                        <text x="16" y="68" fill="${isSafe ? '#34d399' : '#fda4af'}" font-size="8.5" font-weight="bold">
                            ${isSafe ? 'photo.jpg' : '../../../etc/passwd'}
                        </text>

                        <rect x="10" y="86" width="145" height="62" rx="4" fill="#0f172a" />
                        <text x="16" y="102" fill="#64748b" font-size="7">JOINED RAW PATH:</text>
                        <text x="16" y="118" fill="#cbd5e1" font-size="6.5">
                            /var/www/images/ +
                        </text>
                        <text x="16" y="132" fill="${isSafe ? '#34d399' : '#f43f5e'}" font-size="6.5" font-weight="bold">
                            ${isSafe ? 'photo.jpg' : '../../../etc/passwd'}
                        </text>
                    </g>

                    <!-- CONNECTOR TO GATEKEEPER -->
                    <path d="M 185 100 L 210 100" fill="none" stroke="#06b6d4" stroke-width="2" stroke-dasharray="3 3" marker-end="url(#arr-gate-cyan)" />

                    <!-- STEP 2: THE CANONICAL RESOLVER (realpath / path.resolve) -->
                    <g transform="translate(215, 20)">
                        <rect x="0" y="0" width="220" height="160" rx="8" fill="#090d16" stroke="#38bdf8" stroke-width="1.4" />
                        <text x="14" y="24" fill="#38bdf8" font-size="8.5" font-weight="bold">2. CANONICAL RESOLUTION</text>
                        
                        <rect x="12" y="36" width="196" height="34" rx="4" fill="#020617" stroke="#1e293b" />
                        <text x="18" y="50" fill="#94a3b8" font-size="7">SYSCALL: realpath() / Path.resolve()</text>
                        <text x="18" y="62" fill="#38bdf8" font-size="7.5">Resolves all dots & symlinks</text>

                        <!-- Canonical Result Box -->
                        <rect x="12" y="78" width="196" height="70" rx="4" fill="#020617" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-width="1.2" />
                        <text x="18" y="94" fill="#64748b" font-size="7">ABSOLUTE CANONICAL PATH:</text>
                        <text x="18" y="112" fill="${isSafe ? '#34d399' : '#fb7185'}" font-size="8.5" font-weight="bold">
                            ${isSafe ? '/var/www/images/photo.jpg' : '/etc/passwd'}
                        </text>
                        <text x="18" y="134" fill="#94a3b8" font-size="7">
                            ${isSafe ? '✓ Resolves inside filesystem sub-tree' : '⚠️ Stripped of dots, exposed root file!'}
                        </text>
                    </g>

                    <!-- CONNECTOR TO BOUNDARY GATE -->
                    <path d="M 440 100 L 465 100" fill="none" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-width="2" stroke-dasharray="3 3" marker-end="${isSafe ? 'url(#arr-gate-green)' : 'url(#arr-gate-rose)'}" />

                    <!-- STEP 3: THE PREFIX GATEKEEPER INSPECTOR -->
                    <g transform="translate(470, 20)">
                        <rect x="0" y="0" width="275" height="160" rx="8" fill="#0b1120" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-width="1.6" />
                        <text x="14" y="24" fill="${isSafe ? '#34d399' : '#fb7185'}" font-size="8.5" font-weight="bold">
                            3. BOUNDARY PREFIX CHECK
                        </text>

                        <!-- Comparison Logic Box -->
                        <rect x="12" y="36" width="251" height="50" rx="4" fill="#020617" stroke="#1e293b" />
                        <text x="18" y="50" fill="#94a3b8" font-size="7">ASSERTION RULE:</text>
                        <text x="18" y="64" fill="#f59e0b" font-size="7.5">candidate.startsWith(base_dir + "/")</text>
                        <text x="18" y="78" fill="#64748b" font-size="6.5">Base: "/var/www/images/"</text>

                        <!-- Decision Verdict -->
                        <rect x="12" y="94" width="251" height="54" rx="4" fill="${isSafe ? '#052e16' : '#2a0812'}" stroke="${isSafe ? '#10b981' : '#f43f5e'}" stroke-width="1.2" />
                        <text x="18" y="114" fill="${isSafe ? '#34d399' : '#fda4af'}" font-size="8.5" font-weight="bold">
                            ${isSafe ? '✅ PERMITTED: Prefix Matched!' : '⛔ BLOCKED: Traversal Out-Of-Bounds!'}
                        </text>
                        <text x="18" y="132" fill="${isSafe ? '#a7f3d0' : '#fb7185'}" font-size="7">
                            ${isSafe ? 'Stream safe file content to HTTP client' : 'Throw PermissionError ➔ Return 403 Forbidden'}
                        </text>
                    </g>

                    <!-- STEP 4: VISUAL CONFINEMENT ZONE DIAGRAM (Bottom Half) -->
                    <g transform="translate(15, 195)">
                        <!-- Outer Server Filesystem Frame -->
                        <rect x="0" y="0" width="730" height="95" rx="6" fill="#030712" stroke="#1e293b" />
                        <text x="14" y="18" fill="#64748b" font-size="8">SERVER HARD DRIVE (VFS HIERARCHY):</text>

                        <!-- Safe Zone Box -->
                        <rect x="160" y="28" width="410" height="52" rx="4" fill="#052e16" fill-opacity="0.4" stroke="#10b981" stroke-width="1.4" />
                        <text x="175" y="46" fill="#34d399" font-size="8.5" font-weight="bold">
                            🛡️ AUTHORIZED BOUNDARY: /var/www/images/*
                        </text>

                        ${isSafe ? `
                            <!-- Active Safe Target inside Box -->
                            <rect x="175" y="52" width="240" height="22" rx="3" fill="#064e3b" stroke="#10b981" />
                            <text x="185" y="67" fill="#6ee7b7" font-size="7.5" font-weight="bold">
                                ✓ /var/www/images/photo.jpg (INSIDE GREEN ZONE)
                            </text>
                        ` : `
                            <!-- Out-of-bounds target outside the box -->
                            <rect x="14" y="28" width="130" height="52" rx="4" fill="#3b0717" stroke="#f43f5e" stroke-width="1.4" />
                            <text x="22" y="46" fill="#fda4af" font-size="8" font-weight="bold">/etc/passwd</text>
                            <text x="22" y="62" fill="#fb7185" font-size="6.5">OUTSIDE BOUNDARY!</text>
                            <text x="22" y="73" fill="#ef4444" font-size="6.5">⛔ ACCESS DENIED</text>

                            <!-- Laser tripwire between root and images -->
                            <line x1="150" y1="20" x2="150" y2="85" stroke="#f43f5e" stroke-width="2.5" stroke-dasharray="4 2" />
                            <text x="110" y="16" fill="#f43f5e" font-size="7" font-weight="bold">SECURITY TRIPWIRE</text>
                        `}

                        <!-- Public Web root indicator -->
                        <text x="590" y="56" fill="#64748b" font-size="7">Safe assets strictly</text>
                        <text x="590" y="68" fill="#64748b" font-size="7">whitelisted in jail</text>
                    </g>
                </svg>
            </div>

            <!-- Defense Blueprint Code Summary -->
            <div class="p-3 rounded-lg bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300">
                <span class="text-emerald-400 font-bold">Airtight Pattern Blueprint:</span>
                <span class="text-slate-400"> 1. <code class="text-cyan-300">base = os.path.realpath(SAFE_DIR)</code> &bull; 2. <code class="text-cyan-300">candidate = os.path.realpath(os.path.join(base, input))</code> &bull; 3. <code class="text-cyan-300">assert candidate.startswith(base + os.sep)</code>. This defeats all variations of nested dots, encodings, and symlinks in one single check!</span>
            </div>
        </div>
        `;

        // Event Listeners
        const safeBtn = this.container.querySelector('button[data-def-mode="safe"]');
        const atkBtn = this.container.querySelector('button[data-def-mode="attack"]');
        if (safeBtn) safeBtn.onclick = () => { this.inputMode = 'safe'; this.render(); };
        if (atkBtn) atkBtn.onclick = () => { this.inputMode = 'attack'; this.render(); };
    }
}

/**
 * 5. Concept 5 Graphic: Simulator Visual Legend & Architectural Guide
 * Accompanies Section 3's Interactive SVG Engine with visual zone callouts and color meanings.
 */
export class SimulatorGuideLegendGraphic {
    constructor(containerId) {
        this.containerId = containerId;
        this.container = typeof containerId === 'string' ? document.getElementById(containerId) : containerId;
    }

    render() {
        if (!this.container) this.container = document.getElementById(this.containerId);
        if (!this.container) return;

        this.container.innerHTML = `
        <div class="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3 font-mono">
            <div class="flex items-center justify-between text-xs pb-2 border-b border-slate-800/80">
                <span class="text-sky-400 font-bold flex items-center gap-2">
                    <span>🧭 Visual Simulation Guide: Understanding the Interactive Engine</span>
                </span>
                <span class="text-slate-500 text-[11px]">Three-Tier Architectural Map</span>
            </div>

            <!-- Architecture Schematic Grid -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <!-- Zone A -->
                <div class="p-3 rounded-lg bg-slate-900/90 border border-sky-500/30 space-y-1.5">
                    <div class="flex items-center justify-between">
                        <span class="text-sky-400 font-bold text-[11px]">ZONE 1: HTTP INGRESS</span>
                        <span class="w-2 h-2 rounded-full bg-sky-400"></span>
                    </div>
                    <p class="text-[11px] text-slate-300 font-sans leading-relaxed">
                        Represents the client browser sending an untrusted query parameter: <code class="text-sky-300">?filename=...</code>.
                    </p>
                    <div class="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                        Shows parameter encoding: literal, nested, or URL double-hex.
                    </div>
                </div>

                <!-- Zone B -->
                <div class="p-3 rounded-lg bg-slate-900/90 border border-amber-500/30 space-y-1.5">
                    <div class="flex items-center justify-between">
                        <span class="text-amber-400 font-bold text-[11px]">ZONE 2: PATH JOINER SINK</span>
                        <span class="w-2 h-2 rounded-full bg-amber-400"></span>
                    </div>
                    <p class="text-[11px] text-slate-300 font-sans leading-relaxed">
                        The backend application layer. Shows whether the code naively concatenates strings or invokes flawed filter replacements.
                    </p>
                    <div class="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                        Evaluates string buffer before passing to OS kernel.
                    </div>
                </div>

                <!-- Zone C -->
                <div class="p-3 rounded-lg bg-slate-900/90 border border-rose-500/30 space-y-1.5">
                    <div class="flex items-center justify-between">
                        <span class="text-rose-400 font-bold text-[11px]">ZONE 3: KERNEL VFS TREE</span>
                        <span class="w-2 h-2 rounded-full bg-rose-400"></span>
                    </div>
                    <p class="text-[11px] text-slate-300 font-sans leading-relaxed">
                        Operating System Inode hierarchy. Demonstrates the boundary line between the confined folder and root system files.
                    </p>
                    <div class="text-[10px] text-slate-400 pt-1 border-t border-slate-800">
                        Highlights when inode steps cross outside the sandbox.
                    </div>
                </div>
            </div>

            <!-- Color Coded Indicator Key -->
            <div class="pt-2 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                <span class="font-bold text-slate-300">Legend:</span>
                <span class="flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                    <span class="text-emerald-300 font-semibold">Green:</span> Confined / In-Bounds
                </span>
                <span class="flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-rose-400"></span>
                    <span class="text-rose-300 font-semibold">Red:</span> Boundary Breached / Escaped
                </span>
                <span class="flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-amber-400"></span>
                    <span class="text-amber-300 font-semibold">Amber:</span> Filter Evasion / Transmutation
                </span>
                <span class="flex items-center gap-1.5">
                    <span class="w-2 h-2 rounded-full bg-cyan-400"></span>
                    <span class="text-cyan-300 font-semibold">Cyan:</span> Inode Ladder Step Pointers
                </span>
            </div>
        </div>
        `;
    }
}
