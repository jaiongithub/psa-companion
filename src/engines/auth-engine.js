/**
 * Authentication Simulation Engine
 * 100% client-side, deterministic cryptography (MD5, SHA-256, Base64),
 * 10-item candidate lists, Attempt Runner batch evaluation, and HTTP Request parsing.
 */

// =====================================================================
// 1. UTF-8 & Base64 Helpers
// =====================================================================

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export function toUtf8Bytes(str) {
    return encoder.encode(String(str ?? ''));
}

export function toBase64(str) {
    const bytes = toUtf8Bytes(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
}

export function fromBase64(b64) {
    try {
        const clean = String(b64 ?? '').trim().replace(/\s+/g, '');
        const padded = clean + '==='.slice((clean.length + 3) % 4);
        const bin = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return decoder.decode(bytes);
    } catch {
        return null;
    }
}

// =====================================================================
// 2. Synchronous RFC 1321 MD5 (for real cookie hashing & learn demo)
// =====================================================================

const MD5_S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21
];

const MD5_K = Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0);

const rotl = (x, c) => ((x << c) | (x >>> (32 - c))) >>> 0;
const rotr = (x, c) => ((x >>> c) | (x << (32 - c))) >>> 0;

function toHexLE(n) {
    let out = '';
    for (let i = 0; i < 4; i++) out += ((n >>> (i * 8)) & 0xff).toString(16).padStart(2, '0');
    return out;
}

export function md5Hex(input) {
    const src = toUtf8Bytes(input);
    const bitLen = src.length * 8;
    const padLen = ((56 - ((src.length + 1) % 64)) + 64) % 64;
    const msg = new Uint8Array(src.length + 1 + padLen + 8);
    msg.set(src, 0);
    msg[src.length] = 0x80;
    const view = new DataView(msg.buffer);
    view.setUint32(msg.length - 8, bitLen >>> 0, true);
    view.setUint32(msg.length - 4, Math.floor(bitLen / 0x100000000) >>> 0, true);

    let a0 = 0x67452301;
    let b0 = 0xefcdab89;
    let c0 = 0x98badcfe;
    let d0 = 0x10325476;

    for (let offset = 0; offset < msg.length; offset += 64) {
        const M = new Uint32Array(16);
        for (let j = 0; j < 16; j++) M[j] = view.getUint32(offset + j * 4, true);

        let A = a0, B = b0, C = c0, D = d0;
        for (let i = 0; i < 64; i++) {
            let f, g;
            if (i < 16) {
                f = (B & C) | (~B & D);
                g = i;
            } else if (i < 32) {
                f = (D & B) | (~D & C);
                g = (5 * i + 1) % 16;
            } else if (i < 48) {
                f = B ^ C ^ D;
                g = (3 * i + 5) % 16;
            } else {
                f = C ^ (B | ~D);
                g = (7 * i) % 16;
            }
            const temp = D;
            D = C;
            C = B;
            const sum = (A + f + MD5_K[i] + M[g]) >>> 0;
            B = (B + rotl(sum, MD5_S[i])) >>> 0;
            A = temp;
        }
        a0 = (a0 + A) >>> 0;
        b0 = (b0 + B) >>> 0;
        c0 = (c0 + C) >>> 0;
        d0 = (d0 + D) >>> 0;
    }

    return toHexLE(a0) + toHexLE(b0) + toHexLE(c0) + toHexLE(d0);
}

// =====================================================================
// 3. Synchronous FIPS 180-4 SHA-256 (for learn page Hash Machine)
// =====================================================================

const SHA256_K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
]);

export function sha256Hex(input) {
    const src = toUtf8Bytes(input);
    const bitLen = src.length * 8;
    const padLen = ((56 - ((src.length + 1) % 64)) + 64) % 64;
    const msg = new Uint8Array(src.length + 1 + padLen + 8);
    msg.set(src, 0);
    msg[src.length] = 0x80;
    const view = new DataView(msg.buffer);
    view.setUint32(msg.length - 8, Math.floor(bitLen / 0x100000000) >>> 0, false);
    view.setUint32(msg.length - 4, bitLen >>> 0, false);

    let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    const W = new Uint32Array(64);

    for (let offset = 0; offset < msg.length; offset += 64) {
        for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
        for (let i = 16; i < 64; i++) {
            const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
            const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
            W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
        }
        let [a, b, c, d, e, f, g, h] = H;
        for (let i = 0; i < 64; i++) {
            const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            const ch = (e & f) ^ (~e & g);
            const temp1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
            const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const temp2 = (S0 + maj) >>> 0;
            h = g; g = f; f = e;
            e = (d + temp1) >>> 0;
            d = c; c = b; b = a;
            a = (temp1 + temp2) >>> 0;
        }
        H = [
            (H[0] + a) >>> 0, (H[1] + b) >>> 0, (H[2] + c) >>> 0, (H[3] + d) >>> 0,
            (H[4] + e) >>> 0, (H[5] + f) >>> 0, (H[6] + g) >>> 0, (H[7] + h) >>> 0
        ];
    }

    return H.map(w => w.toString(16).padStart(8, '0')).join('');
}

// =====================================================================
// 4. PO-Approved 10-Entry Candidate Lists (Bean Counter Cafe Theme)
// =====================================================================

export const CANDIDATE_USERNAMES = [
    'admin',
    'barista',
    'alice',
    'maya',
    'carlos',
    'sam',
    'guest',
    'manager',
    'omar',
    'support'
];

export const CANDIDATE_PASSWORDS = [
    '123456',
    'password',
    'espresso',
    'qwerty',
    'roast2026',
    'letmein',
    'montoya',
    'superman',
    'hunter2',
    'welcome1'
];

export const CANDIDATE_MFA_CODES = [
    '0000',
    '1042',
    '1234',
    '2026',
    '4287',
    '5555',
    '6190',
    '7391',
    '8842',
    '9999'
];

export function makeStayLoggedInCookie(username, password) {
    return toBase64(`${username}:${md5Hex(password)}`);
}

// =====================================================================
// 5. Simulation Result & Request Parsing Helpers
// =====================================================================

export function buildAuthResult({
    steps,
    filterSummary,
    joinedPath,
    output,
    activeLines,
    isTarget = false,
    blocked = false,
    blockReason = null,
    statusCode = '200 OK',
    verdictLabel = null,
    companionMood = null,
    companionMessage = null,
    extra = {}
}) {
    return {
        steps,
        filterSummary,
        joinedPath,
        canonicalPath: null,
        isTarget,
        output,
        activeLines,
        blocked,
        blockReason,
        statusCode,
        verdictLabel,
        companionMood,
        companionMessage,
        ...extra
    };
}

/**
 * Parses semi-structured request strings typed in the Request Editor / Payload box.
 * Supports key=value query/body pairs, JSON payloads, and Header: value lines.
 */
export function parseAuthInput(rawInput) {
    const raw = String(rawInput ?? '').trim();
    const result = {
        raw,
        path: '',
        headers: {},
        cookies: {},
        params: {},
        json: null
    };

    if (!raw) return result;

    // Detect full JSON object anywhere in input
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
        try {
            result.json = JSON.parse(jsonMatch[0]);
        } catch {
            result.json = null;
        }
    }

    // Normalize single-line path + Cookie/Header separation, then split on newlines, pipes, or &
    const normalized = raw.replace(/\s+(?=(?:Cookie|X-Forwarded-For|X-Forwarded-Host|Host)\s*:)/gi, '\n');
    const tokens = normalized.split(/\r?\n|\||&/);
    for (const tok of tokens) {
        const line = tok.trim();
        if (!line) continue;

        if (line.startsWith('/')) {
            const [pathPart, qs] = line.split('?');
            result.path = pathPart.trim().split(/\s+/)[0];
            if (qs) {
                for (const pair of qs.split('&')) {
                    const [k, ...rest] = pair.split('=');
                    if (k) result.params[k.trim().toLowerCase()] = decodeSafe(rest.join('='));
                }
            }
            continue;
        }

        // Cookie: a=1; b=2
        if (/^cookie\s*:/i.test(line)) {
            const val = line.replace(/^cookie\s*:/i, '').trim();
            for (const c of val.split(';')) {
                const [ck, ...cv] = c.split('=');
                if (ck) result.cookies[ck.trim().toLowerCase()] = cv.join('=').trim();
            }
            continue;
        }

        // Header-Name: value
        const hdrMatch = line.match(/^([A-Za-z0-9-]+)\s*:\s*(.+)$/);
        if (hdrMatch && !line.startsWith('{')) {
            result.headers[hdrMatch[1].trim().toLowerCase()] = hdrMatch[2].trim();
            continue;
        }

        // key=value
        const eqIdx = line.indexOf('=');
        if (eqIdx > 0 && !line.startsWith('{')) {
            const k = line.slice(0, eqIdx).trim().toLowerCase();
            const v = line.slice(eqIdx + 1).trim();
            if (k === 'verify' || k === 'stay-logged-in' || k === 'session') {
                result.cookies[k] = v;
            }
            result.params[k] = decodeSafe(v);
        }
    }

    return result;
}

function decodeSafe(v) {
    try {
        return decodeURIComponent(v.replace(/\+/g, ' '));
    } catch {
        return v;
    }
}

/**
 * Evaluates a 10-item batch attempt list deterministically with simulated timing,
 * response byte counts, and match highlighting.
 */
export function evaluateAttemptBatch(candidates, evaluateSingleFn) {
    const rows = candidates.map((candidate, idx) => {
        const res = evaluateSingleFn(candidate, idx);
        const body = res.body || '';
        return {
            index: idx + 1,
            candidate,
            extra: res.extra || '',
            status: res.status || '200 OK',
            bytes: res.bytes ?? body.length,
            latencyMs: res.latencyMs ?? 14,
            snippet: res.snippet || body.split('\n')[0],
            highlight: Boolean(res.highlight),
            isMatch: Boolean(res.isMatch),
            blocked: Boolean(res.blocked)
        };
    });
    const matched = rows.find(r => r.isMatch) || rows.find(r => r.highlight) || null;
    return { rows, matched };
}
