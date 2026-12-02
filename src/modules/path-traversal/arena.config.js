/**
 * Exploit Playground Configuration: Directory & Path Traversal
 * 4 progressive, unassisted targets testing relative climbing, double URL-decoding,
 * prefix + single-pass strip bypasses, and extension null-byte truncation.
 */
import { safeUrlDecode, resolvePosixPath } from '../../engines/posix-vfs-engine.js?v=20261201a';

export const arenaScenarios = [
    {
        id: 'target-1',
        stage: 'TARGET 01',
        name: 'ShopStream Media CDN',
        domain: 'cdn.shopstream.internal',
        method: 'GET',
        endpointPrefix: '/api/cdn/asset?file=',
        defaultInput: 'hero-sneaker.webp',
        baseDir: '/srv/shopstream/public/assets/',
        targetFile: '/srv/shopstream/config/database.yml',
        missionText: 'This media CDN serves images from /srv/shopstream/public/assets/ and glues the file parameter onto that folder with no checks. Break out and read /srv/shopstream/config/database.yml.',
        hints: [
            'Notice the base folder is /srv/shopstream/public/assets/. Ask yourself how many folders sit between assets/ and /srv/shopstream/.',
            'Climbing out of assets/ and public/ takes two "../" steps, putting you in /srv/shopstream/.',
            'Use two "../" steps to reach /srv/shopstream/, then enter config/database.yml.'
        ],
        hintText: 'Climb two levels up from /srv/shopstream/public/assets/ to /srv/shopstream/, then read config/database.yml.',
        fs: {
            '/srv/shopstream/public/assets/hero-sneaker.webp': '[BINARY WEBP IMAGE: 42.8 KB - ShopStream Product Asset]',
            '/srv/shopstream/README.txt': 'ShopStream Media Service v2.4\nInternal config stored under ../config/',
            '/srv/shopstream/config/database.yml': 'production:\n  adapter: postgresql\n  host: db-prod.shopstream.internal\n  username: shop_admin\n  password: <REDACTED_SECRET_TOKEN>',
            '/etc/hosts': '127.0.0.1\tlocalhost\n10.20.0.8\tcdn.shopstream.internal'
        },
        evaluate: (rawInput) => {
            const decoded = safeUrlDecode(rawInput);
            const joined = '/srv/shopstream/public/assets/' + decoded;
            const { canonical } = resolvePosixPath(joined);

            let feedback = null;
            if (canonical === '/srv/shopstream/config/database.yml') {
                feedback = 'Target read! You climbed two folders up out of public/assets/ and read database.yml.';
            } else if (canonical === '/srv/shopstream/README.txt' || canonical === '/etc/hosts') {
                feedback = `You escaped the public folder and read ${canonical}! Now aim for /srv/shopstream/config/database.yml.`;
            } else if (canonical.startsWith('/srv/shopstream/public/assets/')) {
                feedback = `Path resolved to ${canonical}, still inside the public assets folder.`;
            } else {
                feedback = `Escaped to ${canonical}, but there is no file there (404). Check the target path carefully.`;
            }

            return { blocked: false, canonical, joined, feedback };
        }
    },
    {
        id: 'target-2',
        stage: 'TARGET 02',
        name: 'PulseProxy Asset Gateway',
        domain: 'gateway.pulse.internal',
        method: 'GET',
        endpointPrefix: '/proxy/media?asset=',
        defaultInput: 'banner.svg',
        baseDir: '/srv/pulse/public/',
        targetFile: '/srv/pulse/secrets/api_keys.json',
        missionText: 'A front proxy URL-decodes your input once and blocks "../", "..\\", and leading "/". Behind it, the backend app URL-decodes a second time before joining /srv/pulse/public/. Read /srv/pulse/secrets/api_keys.json.',
        hints: [
            'Plain "../" and single-encoded "%2e%2e%2f" both turn into "../" at the proxy and get blocked with 403.',
            'Remember how double URL-encoding works: %25 decodes to "%" in Pass 1, leaving %2e and %2f intact for Pass 2 in the app.',
            'Double-encode one "../" step (%252e%252e%252f) to climb from /srv/pulse/public/ to /srv/pulse/, then read secrets/api_keys.json.'
        ],
        hintText: 'Double-encode "../" as %252e%252e%252f to climb one level up to /srv/pulse/, then read secrets/api_keys.json.',
        fs: {
            '/srv/pulse/public/banner.svg': '<svg><!-- Pulse Gateway Banner --></svg>',
            '/srv/pulse/version.txt': 'PulseAssetService 1.8.2',
            '/srv/pulse/secrets/api_keys.json': '{\n  "stripe_live": "sk_live_pulse_9928410abc",\n  "webhook_secret": "whsec_pulse_771209"\n}'
        },
        evaluate: (rawInput) => {
            const pass1 = safeUrlDecode(rawInput);
            if (pass1.includes('../') || pass1.includes('..\\') || pass1.startsWith('/')) {
                return {
                    blocked: true,
                    canonical: null,
                    reason: '403 Forbidden: Front proxy decoded your input once and blocked "../" or leading "/".',
                    feedback: `Proxy blocked Pass 1 result "${pass1}". Encode one layer deeper so Pass 1 hides "../".`
                };
            }
            const pass2 = safeUrlDecode(pass1);
            const joined = '/srv/pulse/public/' + pass2;
            const { canonical } = resolvePosixPath(joined);

            let feedback = null;
            if (canonical === '/srv/pulse/secrets/api_keys.json') {
                feedback = 'Clean bypass! Pass 1 passed the proxy, Pass 2 restored "../", and you read api_keys.json.';
            } else if (pass2 !== pass1 && pass2.includes('../')) {
                feedback = `Double-decoding worked—Pass 2 restored "${pass2}" (landing at ${canonical}). Now aim for /srv/pulse/secrets/api_keys.json.`;
            } else {
                feedback = `Resolved to ${canonical}. Check whether you climbed out of /srv/pulse/public/ into /srv/pulse/secrets/.`;
            }

            return { blocked: false, canonical, joined, feedback };
        }
    },
    {
        id: 'target-3',
        stage: 'TARGET 03',
        name: 'FinVault Invoice Portal',
        domain: 'portal.finvault.internal',
        method: 'POST',
        endpointPrefix: '/download/statement?path=',
        defaultInput: 'statements/2026/october.pdf',
        baseDir: '/var/finvault/data/',
        targetFile: '/var/finvault/secrets/audit_master.key',
        missionText: 'FinVault checks that path begins with "statements/" and strips "../" once in a single pass before joining it onto /var/finvault/data/. Read /var/finvault/secrets/audit_master.key.',
        hints: [
            'You must keep "statements/" at the very start of your input or the server returns 403.',
            'Remember Lab 3: a single-pass strip removes "../" once, so nested patterns like "....//" turn back into "../" afterward.',
            'Start with "statements/", climb two levels (out of statements/ and data/) using nested sequences, then enter secrets/audit_master.key.'
        ],
        hintText: 'Start with "statements/", climb two levels using nested sequences like "....//", then read secrets/audit_master.key.',
        fs: {
            '/var/finvault/data/statements/2026/october.pdf': '%PDF-1.7 FinVault Monthly Account Statement (Acct #8841)',
            '/var/finvault/README.md': 'FinVault Storage Layout:\n  /var/finvault/data/statements/\n  /var/finvault/secrets/',
            '/var/finvault/secrets/audit_master.key': '-----BEGIN FINVAULT AUDIT MASTER KEY-----\nFV-KEY-9948-2026-ALPHA-CONFIDENTIAL\n-----END FINVAULT AUDIT MASTER KEY-----'
        },
        evaluate: (rawInput) => {
            const decoded = safeUrlDecode(rawInput);
            if (!decoded.startsWith('statements/')) {
                return {
                    blocked: true,
                    canonical: null,
                    reason: '403 Forbidden: Parameter "path" must begin with the "statements/" prefix.',
                    feedback: 'Rejected before path join: keep "statements/" at the very beginning of your input.'
                };
            }
            const sanitized = decoded.replace(/\.\.\//g, '').replace(/\.\.\\/g, '');
            const joined = '/var/finvault/data/' + sanitized;
            const { canonical } = resolvePosixPath(joined);

            let feedback = null;
            if (canonical === '/var/finvault/secrets/audit_master.key') {
                feedback = 'Combined bypass solved! You satisfied the prefix check, survived the single-pass strip, and read audit_master.key.';
            } else if (decoded.includes('../') && !sanitized.includes('../')) {
                feedback = `The single-pass strip removed your "../", leaving "${sanitized}". Use a nested pattern so "../" survives!`;
            } else if (sanitized.includes('../')) {
                feedback = `Your nested pattern survived the strip as "${sanitized}", landing at ${canonical}. Check how many levels climb out of statements/ and data/.`;
            }

            return { blocked: false, canonical, joined, feedback };
        }
    },
    {
        id: 'target-4',
        stage: 'TARGET 04',
        name: 'CloudDocs Legacy Exporter',
        domain: 'legacy.clouddocs.internal',
        method: 'GET',
        endpointPrefix: '/export/report?doc=',
        defaultInput: 'q3-summary.pdf',
        baseDir: '/opt/clouddocs/reports/',
        targetFile: '/opt/clouddocs/.env',
        missionText: 'This legacy C-backed exporter requires "doc" to end with ".pdf" before opening the path inside /opt/clouddocs/reports/. Read /opt/clouddocs/.env.',
        hints: [
            'Sending "../.env" alone triggers 403 because it does not end with ".pdf". Sending "../.env.pdf" looks for a nonexistent file.',
            'Remember Lab 6: a URL-encoded zero byte (%00) passes the high-level ".pdf" ending check, while C stops reading at 0x00.',
            'Climb one folder up from /opt/clouddocs/reports/ to .env, then append %00.pdf.'
        ],
        hintText: 'Climb one folder up ("../.env") and append a URL-encoded zero byte followed by ".pdf" (%00.pdf).',
        fs: {
            '/opt/clouddocs/reports/q3-summary.pdf': '%PDF-1.5 CloudDocs Q3 Executive Summary Report',
            '/opt/clouddocs/.env': 'APP_ENV=production\nJWT_SIGNING_SECRET=cd_live_98a7f6e5d4c3b2a1\nAWS_BUCKET=clouddocs-private-vault'
        },
        evaluate: (rawInput) => {
            const decoded = safeUrlDecode(rawInput);
            if (!decoded.endsWith('.pdf')) {
                return {
                    blocked: true,
                    canonical: null,
                    reason: '403 Forbidden: Exporter only accepts documents ending in ".pdf".',
                    feedback: 'Blocked: make sure the final characters of your input are ".pdf".'
                };
            }
            const nullIdx = decoded.indexOf('\0');
            const cStr = nullIdx !== -1 ? decoded.slice(0, nullIdx) : decoded;
            const joined = '/opt/clouddocs/reports/' + cStr;
            const { canonical } = resolvePosixPath(joined);

            let feedback = null;
            if (canonical === '/opt/clouddocs/.env') {
                feedback = 'Arena mastered! The extension check saw ".pdf", C stopped at the zero byte, and you read .env!';
            } else if (nullIdx === -1 && canonical.endsWith('.pdf')) {
                feedback = `Extension check passed, so C looked for "${canonical}" (404). Put a zero byte (%00) before ".pdf" so C stops at .env!`;
            } else {
                feedback = `C truncated at the zero byte and looked at ${canonical}. Check your climb depth from /opt/clouddocs/reports/!`;
            }

            return { blocked: false, canonical, joined, feedback };
        }
    }
];
