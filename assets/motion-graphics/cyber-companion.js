/**
 * Cyber Companion ("Byte") & Celebration Motion Graphics Engine
 * Provides an interactive, animated SVG robot mascot that reacts to student actions,
 * guides narrative continuity between labs, and drives the celebration confetti particle system.
 * 100% Client-side, zero external dependencies.
 */

export function renderCompanionSvg({ mood = 'briefing', width = 120, height = 130, showCrown = false } = {}) {
    // Dynamic Visor & Thruster Colors based on Companion Mood
    let visorStop1 = '#22d3ee'; // cyan
    let visorStop2 = '#10b981'; // emerald
    let visorGlowColor = '#06b6d4';
    let antennaColor = '#10b981';
    let moodEyes = `
        <rect x="44" y="38" width="40" height="18" rx="9" fill="url(#compVisorGrad)" filter="url(#compNeonGlow)" />
        <line x1="50" y1="47" x2="78" y2="47" stroke="#ffffff" stroke-opacity="0.85" stroke-width="2.5" stroke-linecap="round">
            <animate attributeName="stroke-dasharray" values="0 28; 28 0; 0 28" dur="2.4s" repeatCount="indefinite" />
        </line>
    `;

    if (mood === 'solved') {
        visorStop1 = '#10b981'; // emerald
        visorStop2 = '#f59e0b'; // amber / gold
        visorGlowColor = '#10b981';
        antennaColor = '#fbbf24';
        moodEyes = `
            <rect x="44" y="38" width="40" height="18" rx="9" fill="url(#compVisorGrad)" filter="url(#compNeonGlow)" />
            <!-- Cheerful Eyes / Curved Happy Arcs -->
            <path d="M 50 48 Q 56 42 62 48" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" />
            <path d="M 66 48 Q 72 42 78 48" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" />
            <!-- Cheerful Sparkles -->
            <polygon points="40,32 42,37 47,38 42,40 40,45 38,40 33,38 38,37" fill="#fbbf24">
                <animate attributeName="opacity" values="0.3;1;0.3" dur="1s" repeatCount="indefinite" />
            </polygon>
            <polygon points="88,32 90,37 95,38 90,40 88,45 86,40 81,38 86,37" fill="#34d399">
                <animate attributeName="opacity" values="1;0.3;1" dur="1s" repeatCount="indefinite" />
            </polygon>
        `;
    } else if (mood === 'blocked') {
        visorStop1 = '#f43f5e'; // rose
        visorStop2 = '#fb923c'; // orange
        visorGlowColor = '#f43f5e';
        antennaColor = '#f43f5e';
        moodEyes = `
            <rect x="44" y="38" width="40" height="18" rx="9" fill="url(#compVisorGrad)" filter="url(#compNeonGlow)" />
            <!-- Warning / Alert Visor Pulse -->
            <text x="64" y="51" fill="#ffffff" font-family="monospace" font-size="11" font-weight="bold" text-anchor="middle">!</text>
            <circle cx="64" cy="47" r="8" fill="none" stroke="#ffffff" stroke-width="1.5" stroke-opacity="0.8">
                <animate attributeName="r" values="5;9;5" dur="1.2s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="1;0.2;1" dur="1.2s" repeatCount="indefinite" />
            </circle>
        `;
    }

    // Optional Victory Crown for Module Completion
    const crownSvg = showCrown ? `
        <!-- Floating Gold Crown -->
        <g>
            <animateTransform attributeName="transform" type="translate" values="0 0; 0 -3; 0 0" dur="2s" repeatCount="indefinite" />
            <polygon points="50,14 54,20 64,12 74,20 78,14 76,23 52,23" fill="#fbbf24" stroke="#d97706" stroke-width="1.2" />
            <circle cx="50" cy="13" r="1.8" fill="#fef08a" />
            <circle cx="64" cy="11" r="2.2" fill="#67e8f9" />
            <circle cx="78" cy="13" r="1.8" fill="#fef08a" />
        </g>
    ` : '';

    return `
    <svg viewBox="0 0 128 140" width="${width}" height="${height}" class="select-none overflow-visible block" aria-hidden="true">
        <defs>
            <linearGradient id="compVisorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="${visorStop1}" />
                <stop offset="100%" stop-color="${visorStop2}" />
            </linearGradient>

            <linearGradient id="compSuitGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#1e293b" />
                <stop offset="100%" stop-color="#090d16" />
            </linearGradient>

            <linearGradient id="compThrusterGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#38bdf8" />
                <stop offset="50%" stop-color="#22d3ee" stop-opacity="0.8" />
                <stop offset="100%" stop-color="#10b981" stop-opacity="0" />
            </linearGradient>

            <filter id="compNeonGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                </feMerge>
            </filter>
        </defs>

        <!-- Entire Robot Entity with Smooth Bobbing Floating Animation -->
        <g>
            <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 0 -8; 0 0"
                dur="3s"
                repeatCount="indefinite"
                calcMode="spline"
                keySplines="0.45 0 0.55 1; 0.45 0 0.55 1"
            />

            <!-- Jetpack Thruster Flame with Morphing / Flickering Animation -->
            <path fill="url(#compThrusterGrad)">
                <animate
                    attributeName="d"
                    values="M 56 106 L 72 106 L 68 126 Q 64 134 60 126 Z;
                            M 56 106 L 72 106 L 70 136 Q 64 146 58 136 Z;
                            M 56 106 L 72 106 L 67 128 Q 64 135 61 128 Z;
                            M 56 106 L 72 106 L 68 126 Q 64 134 60 126 Z"
                    dur="0.35s"
                    repeatCount="indefinite"
                />
                <animate attributeName="opacity" values="0.75; 1; 0.8; 0.75" dur="0.35s" repeatCount="indefinite" />
            </path>

            <!-- Jetpack Backpack -->
            <rect x="52" y="68" width="24" height="40" rx="8" fill="#0b1120" stroke="#38bdf8" stroke-width="1.6" />
            <rect x="56" y="74" width="4" height="18" rx="2" fill="#22d3ee" opacity="0.8">
                <animate attributeName="opacity" values="0.4; 1; 0.4" dur="1.5s" repeatCount="indefinite" />
            </rect>

            <!-- Hovering Legs (Zero-G cyber pose) -->
            <path d="M 50 102 L 44 122 C 42 126, 50 128, 53 123 L 58 104" fill="#0f172a" stroke="#334155" stroke-width="1.8" stroke-linecap="round" />
            <path d="M 70 102 L 78 120 C 80 125, 87 122, 85 117 L 78 102" fill="#0f172a" stroke="#334155" stroke-width="1.8" stroke-linecap="round" />

            <!-- Torso / Chassis -->
            <path d="M 44 65 C 44 54, 84 54, 84 65 L 88 102 C 88 108, 40 108, 40 102 Z" fill="url(#compSuitGrad)" stroke="#334155" stroke-width="1.8" />

            <!-- Core Reactor Diamond Emblem -->
            <polygon points="64,74 71,82 64,90 57,82" fill="none" stroke="${visorStop1}" stroke-width="1.6" />
            <circle cx="64" cy="82" r="2.5" fill="${visorStop2}">
                <animate attributeName="r" values="2; 3.4; 2" dur="1.8s" repeatCount="indefinite" />
            </circle>

            <!-- Arms / Shoulders -->
            <path d="M 42 70 Q 30 78 34 88" fill="none" stroke="#334155" stroke-width="4" stroke-linecap="round" />
            <path d="M 86 70 Q 98 78 94 88" fill="none" stroke="#334155" stroke-width="4" stroke-linecap="round" />
            <circle cx="34" cy="88" r="3.5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2" />
            <circle cx="94" cy="88" r="3.5" fill="#1e293b" stroke="#38bdf8" stroke-width="1.2" />

            <!-- Robot Head / Helmet -->
            <circle cx="64" cy="46" r="26" fill="#0f172a" stroke="#38bdf8" stroke-width="1.8" />

            <!-- Communicator Antenna -->
            <line x1="64" y1="20" x2="64" y2="9" stroke="#38bdf8" stroke-width="1.6" stroke-linecap="round" />
            <circle cx="64" cy="7" r="3.2" fill="${antennaColor}" filter="url(#compNeonGlow)">
                <animate attributeName="r" values="2.6; 4.2; 2.6" dur="1.2s" repeatCount="indefinite" />
            </circle>
            <!-- Antenna Radio Wave Pulse -->
            <circle cx="64" cy="7" r="6" fill="none" stroke="${antennaColor}" stroke-width="1" stroke-opacity="0.8">
                <animate attributeName="r" values="3; 10; 3" dur="1.6s" repeatCount="indefinite" />
                <animate attributeName="opacity" values="0.8; 0; 0.8" dur="1.6s" repeatCount="indefinite" />
            </circle>

            <!-- Glowing Visor (Reacts to mood) -->
            ${moodEyes}

            <!-- Victory Crown if awarded -->
            ${crownSvg}
        </g>
    </svg>
    `;
}

/**
 * High-performance, zero-dependency HTML5 Canvas Confetti Engine
 */
let confettiAnimationId = null;
let confettiParticles = [];

export function launchCelebrationConfetti(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize canvas to match display size
    const resizeCanvas = () => {
        canvas.width = canvas.parentElement ? canvas.parentElement.clientWidth : window.innerWidth;
        canvas.height = canvas.parentElement ? canvas.parentElement.clientHeight : window.innerHeight;
    };
    resizeCanvas();

    const colors = ['#22d3ee', '#10b981', '#38bdf8', '#fbbf24', '#f43f5e', '#a855f7', '#34d399', '#f97316'];
    const particleCount = 120;
    confettiParticles = [];

    for (let i = 0; i < particleCount; i++) {
        confettiParticles.push({
            x: canvas.width * 0.5 + (Math.random() - 0.5) * 80,
            y: canvas.height * 0.35 + (Math.random() - 0.5) * 40,
            vx: (Math.random() - 0.5) * 14,
            vy: -Math.random() * 12 - 4,
            size: Math.random() * 7 + 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 12,
            gravity: 0.28,
            drag: 0.985,
            opacity: 1,
            shape: Math.random() > 0.4 ? 'rect' : 'circle'
        });
    }

    if (confettiAnimationId) {
        cancelAnimationFrame(confettiAnimationId);
    }

    const render = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        let activeCount = 0;
        confettiParticles.forEach(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += p.gravity;
            p.vx *= p.drag;
            p.rotation += p.rotationSpeed;

            if (p.y > canvas.height * 0.7) {
                p.opacity -= 0.012;
            }

            if (p.opacity > 0 && p.y < canvas.height + 50) {
                activeCount++;
                ctx.save();
                ctx.globalAlpha = Math.max(0, p.opacity);
                ctx.translate(p.x, p.y);
                ctx.rotate((p.rotation * Math.PI) / 180);
                ctx.fillStyle = p.color;

                if (p.shape === 'rect') {
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
                } else {
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.restore();
            }
        });

        if (activeCount > 0) {
            confettiAnimationId = requestAnimationFrame(render);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            confettiAnimationId = null;
        }
    };

    render();
}

export function stopCelebrationConfetti() {
    if (confettiAnimationId) {
        cancelAnimationFrame(confettiAnimationId);
        confettiAnimationId = null;
    }
}
