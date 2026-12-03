/**
 * Realistic Bean Counter Cafe Simulators for learn-authentication.html
 * Uses real browserWindow, NetworkPanel, phone OTP cards, email inbox cards,
 * live password hash comparisons, and real countdown lockouts—zero plain <pre> dumps.
 */
import { escapeHtml, collectUi, simBox, panel, storyBox, browserWindow, button, PRIMARY, ChoiceRow, NetworkPanel } from '../web-fundamentals/sim-kit.js?v=20261201c';
import { md5Hex, sha256Hex, toBase64, fromBase64, makeStayLoggedInCookie } from '../../engines/auth-engine.js?v=20261204a';

const cafeHeader = (rightTag = '') => `
    <div class="bg-amber-900 text-amber-50 px-3 py-2 flex items-center justify-between text-xs font-bold">
        <span>☕ Bean Counter Cafe</span>
        ${rightTag ? `<span class="text-[11px] font-mono bg-amber-950/60 px-2 py-0.5 rounded">${escapeHtml(rightTag)}</span>` : ''}
    </div>`;

// =====================================================================
// Section 2: Real Login Form + Live NetworkPanel
// =====================================================================
export class LoginBrowserSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                ${browserWindow('https://bean-counter.cafe/login', 'h-64')}
                <div data-ui="netHost"></div>
            </div>
            ${storyBox('Try signing in as Maya (password: latte123), or enter a wrong password to watch the HTTP request and reply.')}`);
        this.ui = collectUi(host);
        this.net = new NetworkPanel(this.ui.netHost);
        this.renderLogin('maya', 'latte123');
    }

    renderLogin(uVal, pVal, errMsg = '') {
        this.ui.address.textContent = 'https://bean-counter.cafe/login';
        this.ui.page.innerHTML = `
            ${cafeHeader('Guest')}
            <div class="p-4 space-y-2.5 text-xs">
                <div class="font-bold text-slate-900 text-sm">Sign in to Loyalty Rewards</div>
                ${errMsg ? `<div class="p-2 rounded bg-rose-50 border border-rose-200 text-rose-700 font-medium">${escapeHtml(errMsg)}</div>` : ''}
                <div>
                    <label class="block text-[11px] text-slate-500 mb-0.5">Username</label>
                    <input data-login="u" type="text" value="${escapeHtml(uVal)}" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-xs text-slate-900" />
                </div>
                <div>
                    <label class="block text-[11px] text-slate-500 mb-0.5">Password</label>
                    <input data-login="p" type="text" value="${escapeHtml(pVal)}" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-xs text-slate-900" />
                </div>
                <div class="flex flex-wrap gap-2 pt-1">
                    <button type="button" data-action="submit" class="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Sign in</button>
                    <button type="button" data-action="wrong" class="px-2.5 py-1.5 rounded bg-slate-200 hover:bg-slate-300 text-slate-800">Try wrong password</button>
                </div>
            </div>`;
        this.ui.page.querySelector('[data-action="submit"]').onclick = () => {
            const u = this.ui.page.querySelector('[data-login="u"]').value.trim();
            const p = this.ui.page.querySelector('[data-login="p"]').value;
            this.submit(u, p);
        };
        this.ui.page.querySelector('[data-action="wrong"]').onclick = () => {
            this.submit('maya', 'mocha999');
        };
    }

    submit(u, p) {
        const ok = u.toLowerCase() === 'maya' && p === 'latte123';
        if (ok) {
            this.net.add({
                method: 'POST',
                path: '/login',
                status: 302,
                note: '→ /my-account',
                request: `POST /login HTTP/1.1\nHost: bean-counter.cafe\nContent-Type: application/x-www-form-urlencoded\n\nusername=${u}&password=${p}`,
                response: `HTTP/1.1 302 Found\nLocation: /my-account\nSet-Cookie: session=cafe_94a; HttpOnly`
            });
            this.net.add({
                method: 'GET',
                path: '/my-account',
                status: 200,
                request: `GET /my-account HTTP/1.1\nHost: bean-counter.cafe\nCookie: session=cafe_94a`,
                response: `HTTP/1.1 200 OK\nContent-Type: text/html\n\n<h1>Hi Maya — 420 Espresso Pts</h1>`
            });
            this.ui.address.textContent = 'https://bean-counter.cafe/my-account';
            this.ui.page.innerHTML = `
                ${cafeHeader('Signed in: maya')}
                <div class="p-4 space-y-3 text-xs">
                    <div class="p-3 rounded-lg bg-amber-50 border border-amber-200">
                        <div class="text-sm font-bold text-amber-900">☕ Welcome back, Maya!</div>
                        <div class="text-amber-800 mt-1">Balance: <strong>420 Espresso Pts</strong></div>
                    </div>
                    <button type="button" data-action="logout" class="px-3 py-1.5 rounded bg-slate-800 text-white font-semibold">Sign out</button>
                </div>`;
            this.ui.page.querySelector('[data-action="logout"]').onclick = () => this.renderLogin('maya', 'latte123');
            this.ui.story.textContent = 'Look at the Network tab: POST /login carried her form values in the body and came back with 302 Found + Set-Cookie.';
        } else {
            this.net.add({
                method: 'POST',
                path: '/login',
                status: 200,
                note: 'failed',
                request: `POST /login HTTP/1.1\nHost: bean-counter.cafe\nContent-Type: application/x-www-form-urlencoded\n\nusername=${u}&password=${p}`,
                response: `HTTP/1.1 200 OK\nContent-Type: text/html\n\nLogin did not succeed.`
            });
            this.renderLogin(u, p, 'Login did not succeed. Check your username or password.');
            this.ui.story.textContent = 'Because the password did not match, the server stayed on /login (200 OK) with a polite error notice.';
        }
    }
}

// =====================================================================
// Section 3: Password Hashing Storage & Next-Morning Login Check
// =====================================================================
export class HashMachineSim {
    constructor(host) {
        let alg = 'sha256';
        let savedDigest = sha256Hex('latte123');
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${panel('1. Signup Vault (What Cafe Stores)', `
                    <div class="space-y-3">
                        <div data-ui="algRow"></div>
                        <div>
                            <label class="block text-xs text-slate-400 mb-1">Maya's chosen password:</label>
                            <input data-ui="pw" type="text" value="latte123" class="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-sm text-white outline-none focus:border-cyan-400" />
                        </div>
                        <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs space-y-1">
                            <div class="text-slate-400">Stored DB column (user = maya):</div>
                            <div data-ui="stored" class="text-emerald-300 break-all font-bold"></div>
                        </div>
                    </div>`)}
                ${panel('2. Morning Sign-In Check', `
                    <div class="space-y-3">
                        <div>
                            <label class="block text-xs text-slate-400 mb-1">Type a login guess to compare hashes:</label>
                            <input data-ui="guess" type="text" value="latte123" class="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-sm text-white outline-none focus:border-cyan-400" />
                        </div>
                        <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 font-mono text-xs space-y-1">
                            <div class="text-slate-400">hash(guess):</div>
                            <div data-ui="guessHash" class="text-amber-200 break-all"></div>
                        </div>
                        <div data-ui="verdict" class="px-3 py-2 rounded-lg text-xs font-mono font-bold border"></div>
                    </div>`)}
            </div>
            ${storyBox('Try changing one letter in Maya\'s password (latte123 → latte124) to watch the stored digest flip completely.')}`);
        this.ui = collectUi(host);
        const hashFn = (s) => alg === 'md5' ? md5Hex(s) : sha256Hex(s);

        const refresh = () => {
            savedDigest = hashFn(this.ui.pw.value);
            const gDigest = hashFn(this.ui.guess.value);
            const match = savedDigest === gDigest;
            this.ui.stored.textContent = savedDigest;
            this.ui.guessHash.textContent = gDigest;
            this.ui.verdict.textContent = match ? '✓ Digests match — Maya signs in!' : '✗ Digests do not match';
            this.ui.verdict.className = `px-3 py-2 rounded-lg text-xs font-mono font-bold border ${match ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300' : 'bg-rose-950/50 border-rose-500/40 text-rose-300'}`;
        };

        new ChoiceRow(this.ui.algRow, [['sha256', 'SHA-256'], ['md5', 'MD5']], 'sha256', (val) => {
            alg = val;
            refresh();
        });
        this.ui.pw.oninput = refresh;
        this.ui.guess.oninput = refresh;
        refresh();
    }
}

// =====================================================================
// Section 4: Base64 Encoding (Reversible) vs Hashing (One-Way)
// =====================================================================
export class Base64VsHashSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="flex flex-wrap items-center gap-3">
                <label class="text-xs font-mono text-slate-400">Word to pack:</label>
                <input data-ui="inp" type="text" value="maya" class="flex-1 min-w-[160px] px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-sm text-white outline-none focus:border-cyan-400" />
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${panel('Base64 (Two-Way Label)', `
                    <div class="space-y-3 text-xs">
                        <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 font-mono">
                            <span class="text-slate-400">Packed string:</span>
                            <div data-ui="b64Val" class="text-cyan-300 font-bold text-sm mt-1 break-all"></div>
                        </div>
                        <div class="flex items-center gap-2">
                            ${button('data-act="decode"', '← Unpack Base64 Back', PRIMARY)}
                        </div>
                        <div data-ui="b64Out" class="font-mono text-emerald-300 min-h-[1.5rem]"></div>
                    </div>`)}
                ${panel('SHA-256 Hash (One-Way Fingerprint)', `
                    <div class="space-y-3 text-xs">
                        <div class="p-3 rounded-lg bg-slate-900 border border-slate-800 font-mono">
                            <span class="text-slate-400">Digest:</span>
                            <div data-ui="hashVal" class="text-amber-300 font-bold mt-1 break-all"></div>
                        </div>
                        <button type="button" disabled class="px-3 py-2 rounded-lg text-sm border border-slate-800 bg-slate-950 text-slate-500 cursor-not-allowed">
                            ✗ No "Un-hash" button exists
                        </button>
                    </div>`)}
            </div>
            ${storyBox('Encode a word into Base64 and click "Unpack Base64 Back" to see why encoding gives zero secrecy on its own.')}`);
        this.ui = collectUi(host);
        const update = () => {
            const v = this.ui.inp.value;
            this.ui.b64Val.textContent = toBase64(v);
            this.ui.b64Out.textContent = '';
            this.ui.hashVal.textContent = sha256Hex(v);
        };
        this.ui.inp.oninput = update;
        host.querySelector('[data-act="decode"]').onclick = () => {
            const plain = fromBase64(this.ui.b64Val.textContent);
            this.ui.b64Out.textContent = `Unpacked cleanly → "${plain}" (no key needed!)`;
            this.ui.story.textContent = `Base64 decoded "${this.ui.b64Val.textContent}" straight back to "${plain}". Anyone seeing Base64 can read it.`;
        };
        update();
    }
}

// =====================================================================
// Section 5: Reading Normal Server Replies
// =====================================================================
export class ReplyMetricsSim {
    constructor(host) {
        host.innerHTML = simBox(`
            <div class="flex flex-wrap gap-2">
                ${button('data-r="ok"', 'Maya signs in (Success)', PRIMARY)}
                ${button('data-r="fail"', 'Maya types a wrong password (Failure)')}
            </div>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div class="text-slate-500">HTTP Status</div>
                    <div data-ui="st" class="text-base font-bold mt-1"></div>
                </div>
                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div class="text-slate-500">Body Text</div>
                    <div data-ui="msg" class="text-xs font-semibold mt-1 text-slate-200"></div>
                </div>
                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div class="text-slate-500">Body Size</div>
                    <div data-ui="len" class="text-base font-bold mt-1 text-cyan-300"></div>
                </div>
                <div class="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <div class="text-slate-500">Elapsed Time</div>
                    <div data-ui="ms" class="text-base font-bold mt-1 text-amber-300"></div>
                </div>
            </div>
            ${storyBox('Switch between Maya\'s successful sign-in and a normal wrong-password reply to inspect all four signals.')}`);
        this.ui = collectUi(host);
        const show = (kind) => {
            if (kind === 'ok') {
                this.ui.st.textContent = '302 Found';
                this.ui.st.className = 'text-base font-bold mt-1 text-emerald-400';
                this.ui.msg.textContent = 'Redirect → /my-account';
                this.ui.len.textContent = '312 bytes';
                this.ui.ms.textContent = '44 ms';
                this.ui.story.textContent = 'A matching password triggers a 302 redirect forward to Maya\'s rewards page.';
            } else {
                this.ui.st.textContent = '200 OK';
                this.ui.st.className = 'text-base font-bold mt-1 text-rose-400';
                this.ui.msg.textContent = '"Login did not succeed"';
                this.ui.len.textContent = '1,420 bytes';
                this.ui.ms.textContent = '38 ms';
                this.ui.story.textContent = 'A failed sign-in keeps the browser on the login page (200 OK) with an error message.';
            }
        };
        show('ok');
        host.querySelectorAll('[data-r]').forEach(btn => {
            btn.onclick = () => show(btn.dataset.r);
        });
    }
}

// =====================================================================
// Section 7: Interactive Cafe Lockout Door (Browser + 3-Strike LEDs + Timer)
// =====================================================================
export class LockoutBrowserSim {
    constructor(host) {
        let strikes = 0;
        let lockSeconds = 0;
        let timer = null;

        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-center">
                ${browserWindow('https://bean-counter.cafe/login', 'h-60')}
                ${panel('Server Lockout Guard', `
                    <div class="space-y-4">
                        <div class="flex items-center justify-around py-2">
                            ${[1, 2, 3].map(n => `
                                <div class="text-center space-y-1">
                                    <div data-ui="led${n}" class="w-10 h-10 mx-auto rounded-full border-2 border-slate-700 bg-slate-900 transition-colors"></div>
                                    <div class="text-[11px] font-mono text-slate-400">Strike ${n}</div>
                                </div>`).join('')}
                        </div>
                        <div data-ui="doorBox" class="p-3 rounded-xl border text-center font-mono text-xs font-bold"></div>
                    </div>`)}
            </div>
            ${storyBox('Click "Try Wrong Password" three times inside Bean Counter Cafe to watch the strike lights fill, lock, count down, and reopen cleanly.')}`);
        this.ui = collectUi(host);

        const draw = () => {
            for (let i = 1; i <= 3; i++) {
                const el = this.ui[`led${i}`];
                el.className = `w-10 h-10 mx-auto rounded-full border-2 transition-colors ${
                    lockSeconds > 0 ? 'border-rose-400 bg-rose-500 shadow-lg shadow-rose-500/40'
                    : i <= strikes ? 'border-amber-400 bg-amber-500'
                    : 'border-slate-700 bg-slate-900'
                }`;
            }

            if (lockSeconds > 0) {
                this.ui.doorBox.textContent = `LOCKED — Reopens in ${lockSeconds}s`;
                this.ui.doorBox.className = 'p-3 rounded-xl border text-center font-mono text-xs font-bold bg-rose-950/50 border-rose-500/50 text-rose-300';
            } else {
                this.ui.doorBox.textContent = `OPEN — ${strikes} / 3 wrong tries`;
                this.ui.doorBox.className = 'p-3 rounded-xl border text-center font-mono text-xs font-bold bg-emerald-950/40 border-emerald-500/40 text-emerald-300';
            }

            this.ui.page.innerHTML = `
                ${cafeHeader(lockSeconds > 0 ? 'Locked' : 'Open')}
                <div class="p-4 space-y-3 text-xs">
                    <div class="font-bold text-slate-900 text-sm">Maya's Login</div>
                    ${lockSeconds > 0
                        ? `<div class="p-3 rounded-lg bg-rose-50 border border-rose-300 text-rose-800 font-semibold">Too many wrong tries. Please wait ${lockSeconds}s before trying again.</div>`
                        : `<div class="p-2 rounded bg-slate-100 border border-slate-300 font-mono text-slate-700">username=maya · password=bad_guess</div>`}
                    <button type="button" data-act="wrong" ${lockSeconds > 0 ? 'disabled' : ''} class="px-3 py-2 rounded font-bold ${lockSeconds > 0 ? 'bg-slate-300 text-slate-500 cursor-not-allowed' : 'bg-amber-600 hover:bg-amber-500 text-white'}">
                        ${lockSeconds > 0 ? `Locked (${lockSeconds}s)...` : 'Try Wrong Password'}
                    </button>
                </div>`;
            const btn = this.ui.page.querySelector('[data-act="wrong"]');
            if (btn) btn.onclick = onWrong;
        };

        const onWrong = () => {
            if (lockSeconds > 0) return;
            strikes += 1;
            if (strikes >= 3) {
                lockSeconds = 6;
                this.ui.story.textContent = 'Strike 3 hit! The login button locked while the cooldown timer counts down cleanly.';
                draw();
                timer = setInterval(() => {
                    if (!host.isConnected) {
                        clearInterval(timer);
                        return;
                    }
                    lockSeconds -= 1;
                    if (lockSeconds <= 0) {
                        clearInterval(timer);
                        strikes = 0;
                        this.ui.story.textContent = 'Cooldown finished! Strike counter cleared back to 0 / 3 and Maya can try again.';
                    }
                    draw();
                }, 1000);
            } else {
                this.ui.story.textContent = `Wrong attempt #${strikes} counted (${3 - strikes} left before lockout).`;
                draw();
            }
        };

        draw();
    }
}

// =====================================================================
// Section 9: Two-Step Login (Browser + Sealed Halfway Vault + Phone OTP)
// =====================================================================
export class TwoStepPhoneSim {
    constructor(host) {
        let stage = 'step1'; // 'step1' | 'halfway' | 'done'
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div class="lg:col-span-8">${browserWindow('https://bean-counter.cafe/login', 'h-64')}</div>
                <div class="lg:col-span-4">${panel("Maya's Phone", '<div data-ui="phone" class="min-h-[12rem] flex flex-col justify-center"></div>')}</div>
            </div>
            ${storyBox('Sign in Step 1 first. Watch the browser pause in a sealed halfway state until you enter the phone code.')}`);
        this.ui = collectUi(host);

        const render = (err = '') => {
            if (stage === 'step1') {
                this.ui.address.textContent = 'https://bean-counter.cafe/login';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Step 1 of 2')}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="font-bold text-slate-900 text-sm">Enter Password</div>
                        <div class="p-2 rounded bg-slate-100 border border-slate-300 font-mono">maya / latte123</div>
                        <button type="button" data-go="step2" class="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Sign in (Step 1)</button>
                    </div>`;
                this.ui.phone.innerHTML = `<div class="text-center text-xs text-slate-500">No verification messages yet.</div>`;
                this.ui.page.querySelector('[data-go="step2"]').onclick = () => {
                    stage = 'halfway';
                    this.ui.story.textContent = 'Step 1 passed! Notice her account is still sealed at /login2 until the 4-digit phone code is entered.';
                    render();
                };
            } else if (stage === 'halfway') {
                this.ui.address.textContent = 'https://bean-counter.cafe/login2';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Sealed (Halfway)')}
                    <div class="p-4 space-y-2.5 text-xs">
                        <div class="p-2 rounded bg-amber-50 border border-amber-300 text-amber-900 font-semibold">🔒 Loyalty dashboard locked — finish Step 2</div>
                        ${err ? `<div class="text-rose-600 font-semibold">${escapeHtml(err)}</div>` : ''}
                        <div class="flex items-center gap-2">
                            <input data-otp type="text" maxlength="4" placeholder="4-digit code" class="w-32 px-2.5 py-1.5 rounded border border-slate-300 font-mono text-sm text-slate-900" />
                            <button type="button" data-verify class="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold">Verify Code</button>
                        </div>
                    </div>`;
                this.ui.phone.innerHTML = `
                    <div class="p-3 rounded-xl bg-slate-900 border border-cyan-500/40 space-y-1 text-xs">
                        <div class="text-cyan-300 font-bold">📱 SMS Notification</div>
                        <div class="text-slate-200">Bean Counter Cafe code:</div>
                        <div class="text-xl font-mono font-extrabold text-white tracking-widest">4287</div>
                    </div>`;
                this.ui.page.querySelector('[data-verify]').onclick = () => {
                    const v = this.ui.page.querySelector('[data-otp]').value.trim();
                    if (v === '4287') {
                        stage = 'done';
                        this.ui.story.textContent = 'Code 4287 verified! Both checkpoints cleared and Maya\'s full loyalty account opened.';
                        render();
                    } else {
                        render('That code did not match—check Maya\'s phone (4287).');
                    }
                };
            } else {
                this.ui.address.textContent = 'https://bean-counter.cafe/my-account';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Fully Verified ✓')}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold">☕ Welcome, Maya! 420 Espresso Pts unlocked.</div>
                        <button type="button" data-reset class="px-3 py-1.5 rounded bg-slate-800 text-white">Start Over</button>
                    </div>`;
                this.ui.phone.innerHTML = `<div class="text-center text-xs text-emerald-400 font-semibold">✓ Sign-in approved</div>`;
                this.ui.page.querySelector('[data-reset]').onclick = () => { stage = 'step1'; render(); };
            }
        };
        render();
    }
}

// =====================================================================
// Section 11: Forgot Password Browser + Realistic Email Inbox Card
// =====================================================================
export class ResetInboxSim {
    constructor(host) {
        let phase = 'ask'; // 'ask' | 'mailed' | 'form' | 'saved'
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div class="lg:col-span-7">${browserWindow('https://bean-counter.cafe/forgot-password', 'h-64')}</div>
                <div class="lg:col-span-5">${panel("Maya's Email Inbox", '<div data-ui="inbox" class="min-h-[12rem]"></div>')}</div>
            </div>
            ${storyBox('Request a password reset email in the browser, then click the delivered link inside Maya\'s Inbox.')}`);
        this.ui = collectUi(host);

        const draw = (err = '') => {
            if (phase === 'ask' || phase === 'mailed') {
                this.ui.address.textContent = 'https://bean-counter.cafe/forgot-password';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Password Reset')}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="font-bold text-slate-900 text-sm">Forgot your password?</div>
                        <div class="p-2 rounded bg-slate-100 border border-slate-300 font-mono">username=maya · Host: bean-counter.cafe</div>
                        ${phase === 'mailed'
                            ? `<div class="p-2 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">Reset email sent! Check Maya's inbox on the right.</div>`
                            : `<button type="button" data-send class="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Send Reset Email</button>`}
                    </div>`;
                if (phase === 'ask') {
                    this.ui.inbox.innerHTML = `<div class="text-xs text-slate-500 italic pt-4">Inbox empty. Request a reset link on the left.</div>`;
                    this.ui.page.querySelector('[data-send]').onclick = () => {
                        phase = 'mailed';
                        this.ui.story.textContent = 'The server built the link using Host: bean-counter.cafe and delivered a one-time token to Maya\'s inbox.';
                        draw();
                    };
                } else {
                    this.ui.inbox.innerHTML = `
                        <div class="p-3 rounded-xl bg-slate-900 border border-cyan-500/40 space-y-2 text-xs">
                            <div class="font-bold text-white">Bean Counter Password Reset</div>
                            <div class="font-mono text-[11px] text-cyan-300 break-all">https://bean-counter.cafe/forgot-password?token=tk_91c4e</div>
                            <button type="button" data-open-link class="px-3 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold">Open Reset Link →</button>
                        </div>`;
                    this.ui.inbox.querySelector('[data-open-link]').onclick = () => {
                        phase = 'form';
                        this.ui.story.textContent = 'The one-time token opened the new-password form. Both fields must match before saving.';
                        draw();
                    };
                }
            } else if (phase === 'form') {
                this.ui.address.textContent = 'https://bean-counter.cafe/forgot-password?token=tk_91c4e';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Set New Password')}
                    <div class="p-4 space-y-2 text-xs">
                        ${err ? `<div class="text-rose-600 font-semibold">${escapeHtml(err)}</div>` : ''}
                        <input data-n1 type="text" value="cortado2026" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" placeholder="New password" />
                        <input data-n2 type="text" value="cortado2026" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" placeholder="Confirm new password" />
                        <button type="button" data-save class="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Save New Password</button>
                    </div>`;
                this.ui.page.querySelector('[data-save]').onclick = () => {
                    const a = this.ui.page.querySelector('[data-n1]').value;
                    const b = this.ui.page.querySelector('[data-n2]').value;
                    if (!a || a !== b) {
                        draw('Both new-password fields must match.');
                    } else {
                        phase = 'saved';
                        this.ui.story.textContent = 'Both passwords matched! Maya\'s stored digest was updated cleanly and the one-time token expired.';
                        draw();
                    }
                };
            } else {
                this.ui.page.innerHTML = `
                    ${cafeHeader('Updated ✓')}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold">Password saved! You can now sign in with your new password.</div>
                        <button type="button" data-again class="px-3 py-1.5 rounded bg-slate-800 text-white">Restart Demo</button>
                    </div>`;
                this.ui.page.querySelector('[data-again]').onclick = () => { phase = 'ask'; draw(); };
            }
        };
        draw();
    }
}

// =====================================================================
// Lab 05 JIT Interactive Sim: 3-Strike Proxy Gate & X-Forwarded-For Lab
// =====================================================================
export class XffHeaderPreviewSim {
    constructor(host) {
        let trustingXff = true;
        let fakeIpIndex = 1;
        const ipCounts = { '203.0.113.45': 0, '198.51.100.9': 0 };

        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div class="lg:col-span-6">${panel('1. Simulated Visitor Request Through Reverse Proxy', `
                    <div class="space-y-3 text-xs">
                        <div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 leading-relaxed">
                            <strong class="text-cyan-300">What to try:</strong> Click <strong>Send Wrong Login</strong> 3 times to trigger the 3-strike lock on your current IP. Then click <strong>Use New Fake IP</strong> and watch what happens in each backend mode!
                        </div>
                        <div class="flex flex-wrap gap-2 items-end">
                            <div class="flex-1 min-w-[160px]">
                                <label class="block text-slate-400 mb-1">Header <code class="text-cyan-300">X-Forwarded-For</code>:</label>
                                <input data-ui="xffInp" type="text" value="203.0.113.45" class="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 font-mono text-white outline-none focus:border-cyan-400" />
                            </div>
                            <button type="button" data-act="newIp" class="px-3 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-bold">↻ New Fake IP</button>
                        </div>
                        <div data-ui="modeRow"></div>
                        <button type="button" data-act="sendFail" class="w-full py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold">Send Wrong Login Attempt</button>
                    </div>`)}
                </div>
                <div class="lg:col-span-6">${panel('2. Reverse Proxy & Server Rate-Limit Bucket', `
                    <div class="space-y-3 text-xs font-mono">
                        <div class="grid grid-cols-2 gap-2">
                            <div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                                <span class="text-slate-400 text-[11px]">Proxy Socket IP (Real):</span>
                                <div class="text-slate-200 font-bold mt-0.5">198.51.100.9</div>
                            </div>
                            <div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                                <span class="text-slate-400 text-[11px]">Bucket Server Tracks:</span>
                                <div data-ui="trackedIp" class="text-cyan-300 font-bold mt-0.5"></div>
                            </div>
                        </div>
                        <div class="flex items-center justify-around py-2 rounded-xl bg-slate-900/90 border border-slate-800">
                            ${[1, 2, 3].map(n => `
                                <div class="text-center space-y-1">
                                    <div data-ui="sLed${n}" class="w-9 h-9 mx-auto rounded-full border-2 border-slate-700 bg-slate-950 transition-colors"></div>
                                    <div class="text-[10px] text-slate-400">Strike ${n}</div>
                                </div>`).join('')}
                        </div>
                        <div data-ui="recordedBox" class="p-3 rounded-lg border font-bold text-center"></div>
                    </div>`)}
                </div>
            </div>
            ${storyBox('Try hitting 3 strikes, then switch X-Forwarded-For: notice how trusting the editable header grants an unlimited fresh counter each time.')}`);
        this.ui = collectUi(host);

        const draw = (msg = '') => {
            const hdr = this.ui.xffInp.value.trim() || '203.0.113.45';
            const activeKey = trustingXff ? hdr : '198.51.100.9';
            const strikes = ipCounts[activeKey] || 0;
            const locked = strikes >= 3;

            this.ui.trackedIp.textContent = `${activeKey} (${trustingXff ? 'from header' : 'real socket'})`;
            for (let i = 1; i <= 3; i++) {
                this.ui[`sLed${i}`].className = `w-9 h-9 mx-auto rounded-full border-2 transition-colors ${
                    locked ? 'border-rose-400 bg-rose-500 shadow-lg shadow-rose-500/40'
                    : i <= strikes ? 'border-amber-400 bg-amber-500'
                    : 'border-slate-700 bg-slate-950'
                }`;
            }

            if (locked) {
                this.ui.recordedBox.textContent = `403 BLOCKED (${strikes}/3) for ${activeKey}`;
                this.ui.recordedBox.className = 'p-3 rounded-lg border font-bold text-center bg-rose-950/50 border-rose-500/40 text-rose-300';
            } else {
                this.ui.recordedBox.textContent = `200 ALLOWED (${strikes}/3 strikes for ${activeKey})`;
                this.ui.recordedBox.className = 'p-3 rounded-lg border font-bold text-center bg-emerald-950/50 border-emerald-500/40 text-emerald-300';
            }
            if (msg) this.ui.story.textContent = msg;
        };

        new ChoiceRow(this.ui.modeRow, [['trust', 'Vulnerable: Trusts XFF'], ['safe', 'Safe: Real Socket IP']], 'trust', (v) => {
            trustingXff = v === 'trust';
            draw(trustingXff
                ? 'Backend switched to trusting X-Forwarded-For! Rotating the header now moves into a brand-new rate bucket.'
                : 'Backend switched to verified TCP socket IP (198.51.100.9): changing X-Forwarded-For no longer avoids the strike meter!');
        });

        host.querySelector('[data-act="newIp"]').onclick = () => {
            fakeIpIndex += 1;
            const nextIp = `203.0.113.${44 + fakeIpIndex}`;
            this.ui.xffInp.value = nextIp;
            draw(trustingXff
                ? `Changed X-Forwarded-For to ${nextIp} → backend now checks a fresh 0/3 counter!`
                : `Changed X-Forwarded-For to ${nextIp}, yet Safe mode still tracks your real socket (198.51.100.9).`);
        };

        host.querySelector('[data-act="sendFail"]').onclick = () => {
            const hdr = this.ui.xffInp.value.trim() || '203.0.113.45';
            const activeKey = trustingXff ? hdr : '198.51.100.9';
            const cur = ipCounts[activeKey] || 0;
            if (cur >= 3) {
                draw(`IP ${activeKey} is already BLOCKED (3/3)! ${trustingXff ? 'Click "↻ New Fake IP" to see the bypass.' : 'Safe mode blocks header bypasses cleanly!'}`);
                return;
            }
            ipCounts[activeKey] = cur + 1;
            draw(ipCounts[activeKey] >= 3
                ? `Strike 3 hit on ${activeKey}! Rate guard locked with HTTP 403.`
                : `Recorded failed login #${ipCounts[activeKey]} / 3 against bucket ${activeKey}.`);
        };

        this.ui.xffInp.oninput = () => draw();
        draw();
    }
}

// =====================================================================
// Lab 14 JIT Micro-Sim: Multi-Field Validation Order Checker
// =====================================================================
export class ValidationOrderSim {
    constructor(host) {
        let curGuess = 'wrong123';
        let n1 = 'newpassA';
        let n2 = 'newpassB';
        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                ${panel('1. Simulated Change-Password Form (Target: bob)', `
                    <div class="space-y-2 text-xs">
                        <div>
                            <label class="block text-slate-400 mb-0.5">Current password guess (real pw is <code class="text-emerald-300">espresso</code>):</label>
                            <input data-ui="cur" type="text" value="wrong123" class="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 font-mono text-white" />
                        </div>
                        <div class="grid grid-cols-2 gap-2">
                            <div>
                                <label class="block text-slate-400 mb-0.5">new-password-1:</label>
                                <input data-ui="n1" type="text" value="newpassA" class="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 font-mono text-white" />
                            </div>
                            <div>
                                <label class="block text-slate-400 mb-0.5">new-password-2:</label>
                                <input data-ui="n2" type="text" value="newpassB" class="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 font-mono text-white" />
                            </div>
                        </div>
                        <div class="flex flex-wrap gap-2 pt-1">
                            ${button('data-act="wrong"', 'Test wrong current pw', '')}
                            ${button('data-act="right"', 'Test "espresso" (right)', PRIMARY)}
                        </div>
                    </div>`)}
                ${panel('2. Server Gate Execution Trace', `
                    <div data-ui="trace" class="space-y-2 text-xs font-mono"></div>`)}
            </div>
            ${storyBox('Keep new-password-1 and new-password-2 different, then switch current-password from a wrong guess to "espresso" to watch Gate 2 reveal a match.')}`);
        this.ui = collectUi(host);

        const run = () => {
            curGuess = this.ui.cur.value;
            n1 = this.ui.n1.value;
            n2 = this.ui.n2.value;
            const g1 = curGuess === 'espresso';
            const g2 = g1 && n1 === n2 && n1.length > 0;
            this.ui.trace.innerHTML = `
                <div class="p-2.5 rounded-lg border ${g1 ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' : 'bg-rose-950/40 border-rose-500/40 text-rose-300'}">
                    Gate 1 (current-password check): ${g1 ? '✓ PASSED' : '✗ FAILED → "Current password is incorrect"'}
                </div>
                <div class="p-2.5 rounded-lg border ${!g1 ? 'bg-slate-900 border-slate-800 text-slate-500' : g2 ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300' : 'bg-amber-950/50 border-amber-500/40 text-amber-200'}">
                    Gate 2 (new1 === new2): ${!g1 ? 'Skipped (stopped at Gate 1)' : g2 ? '✓ Both match → Password overwritten!' : '✗ MISMATCH → "New passwords do not match" (Reveals Gate 1 passed!)'}
                </div>`;
        };

        this.ui.cur.oninput = run;
        this.ui.n1.oninput = run;
        this.ui.n2.oninput = run;
        host.querySelector('[data-act="wrong"]').onclick = () => { this.ui.cur.value = 'wrong123'; run(); };
        host.querySelector('[data-act="right"]').onclick = () => { this.ui.cur.value = 'espresso'; run(); };
        run();
    }
}

// =====================================================================
// Learn Sec 2: Single Window Switchable Across All 3 Auth Factor Types
// =====================================================================
export class AuthFactorsWindow {
    constructor(host, ScenePlayerClass, scenes) {
        const tabs = [
            { id: 'knowledge', icon: '🔑', title: '1. Something You Know', note: 'Knowledge factor — Maya provides a secret password or security question answer.' },
            { id: 'possession', icon: '📱', title: '2. Something You Have', note: 'Possession factor — Maya approves using her physical phone code or security USB key.' },
            { id: 'inherence', icon: '🖐️', title: '3. Something You Are or Do', note: 'Inherence factor — Maya provides biometrics (fingerprint/face) or behavioral typing rhythm.' }
        ];
        let active = 'knowledge';
        let player = null;

        host.innerHTML = simBox(`
            <div class="space-y-4">
                <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                    <div class="text-xs font-mono font-bold text-cyan-300">ONE LOGIN WINDOW · SWITCH WHAT MAYA PROVIDES</div>
                    <div class="flex flex-wrap gap-2" data-ui="tabBar">
                        ${tabs.map(t => `<button type="button" data-tab="${t.id}" class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors"></button>`).join('')}
                    </div>
                </div>
                <div data-ui="modeNote" class="text-xs sm:text-sm text-slate-300 bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5"></div>
                <div data-ui="stageHost"></div>
            </div>
        `);

        this.ui = collectUi(host);

        const select = (id, autoplay = false) => {
            active = id;
            const info = tabs.find(t => t.id === id);
            this.ui.modeNote.textContent = info.note;
            host.querySelectorAll('[data-tab]').forEach(btn => {
                const t = tabs.find(x => x.id === btn.dataset.tab);
                const on = t.id === id;
                btn.textContent = `${t.icon} ${t.title}`;
                btn.className = on
                    ? 'px-3 py-1.5 rounded-lg text-xs font-bold border bg-cyan-500 text-slate-950 border-cyan-400'
                    : 'px-3 py-1.5 rounded-lg text-xs font-bold border bg-slate-900 text-slate-300 border-slate-700 hover:border-cyan-500/50';
            });
            if (player) player.destroy();
            player = new ScenePlayerClass(this.ui.stageHost, scenes[id]);
            if (autoplay && !player.reducedMotion) player.play();
        };

        host.querySelectorAll('[data-tab]').forEach(btn => {
            btn.onclick = () => select(btn.dataset.tab, true);
        });
        select('knowledge', false);
    }
}

// =====================================================================
// Learn Sec 4: Coffee Shop Story Interactive Simulation
// How Bean Counter Cafe Remembers Users Across Mechanisms
// =====================================================================
export class CoffeeShopMemorySim {
    constructor(host) {
        let mode = 'password'; // 'password' | 'mfa' | 'stay' | 'reset'
        let loggedIn = false;
        let halfway = false;
        let stayCookie = false;
        let sessionCookie = false;
        let day = 'Monday Morning';
        let resetEmailSent = false;

        host.innerHTML = simBox(`
            <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                <div class="flex flex-wrap gap-2">
                    <button type="button" data-mode="password" class="px-3 py-1.5 rounded-lg text-xs font-bold border"></button>
                    <button type="button" data-mode="mfa" class="px-3 py-1.5 rounded-lg text-xs font-bold border"></button>
                    <button type="button" data-mode="stay" class="px-3 py-1.5 rounded-lg text-xs font-bold border"></button>
                    <button type="button" data-mode="reset" class="px-3 py-1.5 rounded-lg text-xs font-bold border"></button>
                </div>
                <span data-ui="dayChip" class="px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-amber-950/60 border border-amber-500/40 text-amber-200"></span>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div class="lg:col-span-7">${browserWindow('https://bean-counter.cafe/login', 'h-64')}</div>
                <div class="lg:col-span-5 flex flex-col gap-3">
                    ${panel('Browser Memory & Cafe Ledger', `
                        <div class="space-y-2.5 text-xs font-mono">
                            <div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                                <span class="text-slate-400">Browser Cookie Jar:</span>
                                <div data-ui="jarView" class="mt-1 space-y-1"></div>
                            </div>
                            <div class="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                                <span class="text-slate-400">Maya\'s Phone / Inbox:</span>
                                <div data-ui="deviceView" class="mt-1 text-slate-300"></div>
                            </div>
                            <div class="flex flex-wrap gap-2 pt-1">
                                <button type="button" data-act="restart" class="w-full px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-sans font-bold text-slate-200">
                                    🌙 Close Browser Tonight → Open Tuesday Morning
                                </button>
                            </div>
                        </div>`)}
                </div>
            </div>
            ${storyBox('Walk Maya through Bean Counter Cafe across mechanisms—or click "Close Browser Tonight" to see which badges survive until Tuesday morning.')}`);

        this.ui = collectUi(host);

        const modeMeta = {
            password: '1. Password Login',
            mfa: '2. Multi-Factor (2FA)',
            stay: '3. Stay Logged In',
            reset: '4. Password Reset'
        };

        const draw = (errMsg = '') => {
            host.querySelectorAll('[data-mode]').forEach(b => {
                const m = b.dataset.mode;
                const on = m === mode;
                b.textContent = modeMeta[m];
                b.className = on
                    ? 'px-3 py-1.5 rounded-lg text-xs font-bold border bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'px-3 py-1.5 rounded-lg text-xs font-bold border bg-slate-900 text-slate-300 border-slate-700 hover:border-emerald-500/50';
            });

            this.ui.dayChip.textContent = day;
            this.ui.jarView.innerHTML = (!sessionCookie && !stayCookie)
                ? '<div class="text-slate-500">(empty — server sees a stranger)</div>'
                : `${sessionCookie ? '<div class="text-cyan-300">🍪 session=cup_42 (cleared on quit)</div>' : ''}
                   ${stayCookie ? '<div class="text-amber-300">⭐ stay-logged-in=token_30d (persists!)</div>' : ''}`;

            if (mode === 'mfa' && halfway) {
                this.ui.deviceView.innerHTML = '<div class="p-2 rounded bg-cyan-950/60 border border-cyan-500/40 text-cyan-200">📱 SMS from Cafe: <strong>4287</strong></div>';
            } else if (mode === 'reset' && resetEmailSent) {
                this.ui.deviceView.innerHTML = '<div class="p-2 rounded bg-amber-950/50 border border-amber-500/40 text-amber-200">📧 Inbox Link: <span class="underline cursor-pointer" data-open-reset>token=tk_maya_51 (Click)</span></div>';
                this.ui.deviceView.querySelector('[data-open-reset]').onclick = () => {
                    this.ui.address.textContent = 'https://bean-counter.cafe/reset?token=tk_maya_51';
                    this.ui.page.innerHTML = `
                        ${cafeHeader('New Password')}
                        <div class="p-4 space-y-2.5 text-xs">
                            <div class="font-bold text-slate-900">Choose New Password for Maya</div>
                            <input data-np type="text" value="cortado2026" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                            <button type="button" data-save-pw class="px-3 py-1.5 rounded bg-emerald-600 text-white font-bold">Save &amp; Sign In</button>
                        </div>`;
                    this.ui.page.querySelector('[data-save-pw]').onclick = () => {
                        resetEmailSent = false;
                        loggedIn = true;
                        sessionCookie = true;
                        this.ui.story.textContent = 'Maya redeemed her one-time email token, updated her password digest, and entered her account cleanly.';
                        draw();
                    };
                };
            } else {
                this.ui.deviceView.innerHTML = '<span class="text-slate-500">Waiting normally...</span>';
            }

            if (loggedIn) {
                this.ui.address.textContent = 'https://bean-counter.cafe/my-account';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Remembered: maya ✓')}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="p-3 rounded-lg bg-amber-50 border border-amber-200">
                            <div class="text-sm font-bold text-amber-900">☕ Welcome back, Maya!</div>
                            <div class="text-amber-800 mt-1">Bean Counter Cafe recognizes your session badge and shows your <strong>420 Espresso Pts</strong>.</div>
                        </div>
                        <button type="button" data-out class="px-3 py-1.5 rounded bg-slate-800 text-white font-semibold">Sign Out</button>
                    </div>`;
                this.ui.page.querySelector('[data-out]').onclick = () => {
                    loggedIn = false; halfway = false; sessionCookie = false; stayCookie = false;
                    this.ui.story.textContent = 'Maya signed out and cleared both badges.';
                    draw();
                };
                return;
            }

            if (mode === 'password' || mode === 'stay') {
                this.ui.address.textContent = 'https://bean-counter.cafe/login';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Guest')}
                    <div class="p-4 space-y-2.5 text-xs">
                        <div class="font-bold text-slate-900 text-sm">Sign in (${mode === 'stay' ? 'with Remember-Me' : 'Password + Session'})</div>
                        <div class="p-2 rounded bg-slate-100 border border-slate-300 font-mono text-slate-800">username=maya · password=latte123</div>
                        ${mode === 'stay' ? `<label class="flex items-center gap-2 text-slate-700 font-semibold"><input type="checkbox" data-chk checked class="accent-emerald-600" /> Keep me logged in across browser restarts</label>` : ''}
                        <button type="button" data-go class="px-3.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Sign in</button>
                    </div>`;
                this.ui.page.querySelector('[data-go]').onclick = () => {
                    loggedIn = true;
                    sessionCookie = true;
                    stayCookie = mode === 'stay' && Boolean(this.ui.page.querySelector('[data-chk]')?.checked);
                    this.ui.story.textContent = stayCookie
                        ? 'Cafe saved a persistent stay-logged-in token! Now click "Close Browser Tonight" on the right to test Tuesday morning.'
                        : 'Cafe checked Maya\'s password digest and issued a short session cookie for this browser visit.';
                    draw();
                };
            } else if (mode === 'mfa') {
                if (!halfway) {
                    this.ui.address.textContent = 'https://bean-counter.cafe/login';
                    this.ui.page.innerHTML = `
                        ${cafeHeader('Step 1 of 2')}
                        <div class="p-4 space-y-2.5 text-xs">
                            <div class="font-bold text-slate-900 text-sm">Step 1: Enter Password</div>
                            <div class="p-2 rounded bg-slate-100 border border-slate-300 font-mono text-slate-800">maya · latte123</div>
                            <button type="button" data-s1 class="px-3.5 py-1.5 rounded bg-emerald-600 text-white font-bold">Verify Password →</button>
                        </div>`;
                    this.ui.page.querySelector('[data-s1]').onclick = () => {
                        halfway = true;
                        this.ui.story.textContent = 'Step 1 passed! Notice her account is still waiting for Step 2: check Maya\'s phone code on the right (4287).';
                        draw();
                    };
                } else {
                    this.ui.address.textContent = 'https://bean-counter.cafe/login2';
                    this.ui.page.innerHTML = `
                        ${cafeHeader('Step 2 · 2FA Check')}
                        <div class="p-4 space-y-2.5 text-xs">
                            <div class="p-2 rounded bg-amber-50 border border-amber-300 text-amber-900 font-semibold">Enter the 4-digit SMS code from Maya\'s phone:</div>
                            ${errMsg ? `<div class="text-rose-600 font-semibold">${escapeHtml(errMsg)}</div>` : ''}
                            <div class="flex gap-2">
                                <input data-code type="text" value="4287" maxlength="4" class="w-28 px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                                <button type="button" data-s2 class="px-3 py-1.5 rounded bg-cyan-600 text-white font-bold">Confirm Code</button>
                            </div>
                        </div>`;
                    this.ui.page.querySelector('[data-s2]').onclick = () => {
                        if (this.ui.page.querySelector('[data-code]').value.trim() === '4287') {
                            halfway = false;
                            loggedIn = true;
                            sessionCookie = true;
                            this.ui.story.textContent = 'Both Knowledge (password) AND Possession (phone code 4287) passed—Maya enters her cafe account!';
                            draw();
                        } else {
                            draw('Wrong SMS code—check Maya\'s phone panel (4287).');
                        }
                    };
                }
            } else {
                this.ui.address.textContent = 'https://bean-counter.cafe/forgot-password';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Recovery')}
                    <div class="p-4 space-y-2.5 text-xs">
                        <div class="font-bold text-slate-900 text-sm">Forgot your password?</div>
                        <div class="p-2 rounded bg-slate-100 border border-slate-300 font-mono text-slate-800">account: maya@bean-counter.cafe</div>
                        <button type="button" data-mail class="px-3.5 py-1.5 rounded bg-amber-600 hover:bg-amber-500 text-white font-bold">Send One-Time Email Link</button>
                    </div>`;
                this.ui.page.querySelector('[data-mail]').onclick = () => {
                    resetEmailSent = true;
                    this.ui.story.textContent = 'Cafe emailed a single-use token to Maya\'s inbox—click the underlined link on the right!';
                    draw();
                };
            }
        };

        host.querySelectorAll('[data-mode]').forEach(btn => {
            btn.onclick = () => {
                mode = btn.dataset.mode;
                loggedIn = false;
                halfway = false;
                sessionCookie = false;
                stayCookie = false;
                resetEmailSent = false;
                day = 'Monday Morning';
                draw();
            };
        });

        host.querySelector('[data-act="restart"]').onclick = () => {
            day = 'Tuesday Morning';
            sessionCookie = false;
            halfway = false;
            if (stayCookie) {
                loggedIn = true;
                this.ui.story.textContent = 'Tuesday Morning: short session expired overnight, yet Bean Counter Cafe remembered Maya cleanly via her persistent stay-logged-in cookie!';
            } else {
                loggedIn = false;
                this.ui.story.textContent = 'Tuesday Morning: temporary session vanished when the browser closed—Bean Counter Cafe treats Maya as a Guest until she proves who she is again!';
            }
            draw();
        };

        draw();
    }
}

// Shared terminal helper for typing discovered secrets letter-by-letter in large monospace text
function mountRevealTerminal(host, logEl, boxEl, bigEl, { lines, secret, finishMsg, onDone }) {
    let stepIdx = 0;
    const addLine = (txt, cls = 'text-emerald-400/90') => {
        const d = document.createElement('div');
        d.className = cls;
        d.textContent = txt;
        logEl.appendChild(d);
        logEl.scrollTop = logEl.scrollHeight;
    };

    boxEl.classList.add('hidden');
    bigEl.textContent = '';

    const t1 = setInterval(() => {
        if (!host.isConnected) {
            clearInterval(t1);
            if (onDone) onDone();
            return;
        }
        if (stepIdx < lines.length) {
            const [txt, cls] = lines[stepIdx++];
            addLine(txt, cls || 'text-slate-400');
            return;
        }
        clearInterval(t1);
        boxEl.classList.remove('hidden');
        let cIdx = 0;
        const t2 = setInterval(() => {
            if (!host.isConnected) {
                clearInterval(t2);
                if (onDone) onDone();
                return;
            }
            cIdx += 1;
            bigEl.textContent = secret.slice(0, cIdx);
            if (cIdx >= secret.length) {
                clearInterval(t2);
                if (finishMsg) addLine(finishMsg, 'text-amber-300 font-bold');
                if (onDone) onDone();
            }
        }, 115);
    }, 145);
}

const terminalShell = ({ title = 'auditor@sandbox ~/tools', tag = 'SIMULATED CHECK', targetPlaceholder = 'enumerated user...', btnLabel = '▶ Test Password List', headerExtra = '' }) => `
    <div class="rounded-xl bg-[#030712] border border-emerald-500/40 p-4 space-y-3 shadow-lg shadow-emerald-950/20 flex-1 flex flex-col">
        <div class="flex items-center justify-between border-b border-emerald-500/20 pb-2">
            <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                <span class="ml-1 text-[11px] font-mono font-bold text-emerald-300">${escapeHtml(title)}</span>
            </div>
            <span class="text-[10px] font-mono text-emerald-500/80">${escapeHtml(tag)}</span>
        </div>
        ${headerExtra}
        <div class="flex flex-col sm:flex-row gap-2">
            <div class="flex items-center bg-slate-950 border border-emerald-500/30 rounded-lg px-2.5 py-1.5 flex-1">
                <span class="text-[11px] font-mono text-emerald-500 mr-1.5 select-none">target=</span>
                <input data-ui="bfTarget" type="text" placeholder="${escapeHtml(targetPlaceholder)}" autocomplete="off" spellcheck="false"
                    class="bg-transparent border-none outline-none text-xs font-mono text-emerald-200 flex-1 min-w-0" />
            </div>
            <button type="button" data-act="brute"
                class="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono font-bold text-xs transition-colors whitespace-nowrap">
                ${escapeHtml(btnLabel)}
            </button>
        </div>
        <div data-ui="termLog" class="bg-black/80 border border-slate-800 rounded-lg p-3 font-mono text-[11px] text-emerald-400/90 h-32 overflow-y-auto space-y-1 leading-relaxed">
            <div class="text-slate-500">[*] Ready. Observe the storefront replies above, then test your hypothesis here.</div>
        </div>
        <div data-ui="crackedBox" class="hidden rounded-xl bg-emerald-950/50 border-2 border-emerald-400/70 p-3.5 text-center space-y-1.5">
            <div data-ui="crackedLabel" class="text-[10px] font-mono uppercase tracking-widest text-emerald-300">Recovered Value — Type into Store Login:</div>
            <div data-ui="bigPass" class="text-2xl sm:text-4xl font-mono font-extrabold tracking-widest text-emerald-300 min-h-[2.5rem] select-all"></div>
        </div>
    </div>`;

// =====================================================================
// Archetype A (Labs 1, 4, 5, 6, 7, 8):
// Real Bean Counter Store Login + Clue Log + Interactive Check Terminal
// =====================================================================
export class StoreLoginEnumerationWorkbench {
    constructor(host, onSubmitPayload, lab) {
        const mode = lab.workbenchMode || 'diff-resp';
        const meta = typeof lab.getChallengeTarget === 'function'
            ? lab.getChallengeTarget()
            : { users: ['carlos', 'alice', 'marcus', 'elena', 'daniel'], user: 'carlos', pass: 'espresso', wordlist: ['123456', 'welcome1', 'espresso', 'cortado'] };

        const history = [];
        const triedUsers = new Set();
        const userFails = {};
        let enumeratedUser = '';
        let signedInUser = '';
        let runningBrute = false;
        let ipStrikes = 0;
        let ipLocked = false;
        let jsonReqUsed = 0;
        let acctCooldownCleared = false;

        const isEnumMode = ['diff-resp', 'subtle-diff', 'timing-xff', 'account-lock'].includes(mode);
        const isJsonMode = mode === 'json-array';

        const headerExtras = mode === 'timing-xff' ? `
            <label class="flex items-center gap-2 text-xs text-slate-300 font-mono">
                <input type="checkbox" data-ui="chkXff" class="accent-emerald-500" />
                <span>Rotate X-Forwarded-For IP header on each attempt</span>
            </label>`
            : mode === 'ip-reset' ? `
            <label class="flex items-center gap-2 text-xs text-slate-300 font-mono">
                <input type="checkbox" data-ui="chkInterleave" class="accent-emerald-500" />
                <span>Sign in as wiener:peter after every 2 guesses to clear IP strikes</span>
            </label>` : '';

        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div class="lg:col-span-6 flex flex-col gap-3">
                    ${browserWindow(isJsonMode ? 'https://bean-counter.cafe/mobile-api' : 'https://bean-counter.cafe/login', 'min-h-[22rem]')}
                </div>

                <div class="lg:col-span-6 flex flex-col gap-4">
                    <div class="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
                        <div class="flex items-center justify-between gap-2">
                            <span class="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">Server Reply Observation Log</span>
                            <span data-ui="obsBadge" class="text-[11px] font-mono text-slate-400">Ready</span>
                        </div>
                        <p data-ui="obsHint" class="text-xs text-slate-400"></p>
                        <div data-ui="obsRows" class="divide-y divide-slate-800/80 max-h-36 overflow-y-auto text-xs font-mono">
                            <div class="py-2 text-slate-500 italic">No attempts sent yet — interact with Bean Counter Store on the left.</div>
                        </div>
                    </div>

                    ${terminalShell({
                        title: isJsonMode ? 'api-tester@sandbox ~/mobile' : 'password-check@sandbox ~/tools',
                        tag: mode.toUpperCase(),
                        targetPlaceholder: isEnumMode ? 'enumerated username...' : 'carlos',
                        btnLabel: isJsonMode ? '▶ Test JSON Array Batch' : '▶ Brute Force Password',
                        headerExtra: headerExtras
                    })}
                </div>
            </div>
        `);

        this.ui = collectUi(host);
        if (!isEnumMode) this.ui.bfTarget.value = meta.user || 'carlos';

        const obsHints = {
            'diff-resp': 'Try the 5 customer names in the store form and watch which name prints a different error wording.',
            'subtle-diff': 'Both replies look nearly alike! Compare exact punctuation and Byte counts across all 5 names.',
            'timing-xff': 'Notice the 3-attempt IP block, X-Forwarded-For header, and elapsed ms when sending long passwords.',
            'ip-reset': 'IP blocks after 3 wrong tries—watch how signing in as wiener:peter resets the IP strike meter to 0.',
            'account-lock': 'Test rapid guesses across the 5 names to spot which real account enters locked cooldown.',
            'json-array': 'Mobile API stops at 3 single requests—watch how a JSON password list runs inside 1 call.'
        };
        this.ui.obsHint.textContent = obsHints[mode] || '';

        const renderStore = (uVal = isEnumMode ? '' : meta.user, pVal = mode === 'timing-xff' ? 'aaaaaaaaaaaaaaaaaaaa' : 'test123', xffVal = '198.51.100.1', banner = null) => {
            if (signedInUser) {
                this.ui.address.textContent = 'https://bean-counter.cafe/store';
                this.ui.page.innerHTML = `
                    ${cafeHeader(`Signed in: ${signedInUser}`)}
                    <div class="p-5 space-y-4 text-xs">
                        <div class="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-400 space-y-1.5">
                            <div class="text-base font-extrabold text-emerald-900">☕ Welcome back, ${escapeHtml(signedInUser)}!</div>
                            <div class="text-emerald-800">Store account verified! You completed this Bean Counter Cafe challenge.</div>
                            <div class="inline-block px-2.5 py-1 rounded-full bg-emerald-600 text-white font-mono font-bold text-[11px] mt-1">SANDBOX SOLVED · 420 pts</div>
                        </div>
                        <button type="button" data-act="signout" class="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-white font-semibold">Sign Out</button>
                    </div>`;
                this.ui.page.querySelector('[data-act="signout"]').onclick = () => {
                    signedInUser = '';
                    renderStore(enumeratedUser || uVal, '');
                };
                return;
            }

            if (isJsonMode) {
                this.ui.address.textContent = 'https://bean-counter.cafe/login (JSON API)';
                this.ui.page.innerHTML = `
                    ${cafeHeader(`Requests: ${jsonReqUsed}/3`)}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="font-bold text-slate-900 text-sm">Mobile App Login Payload (JSON)</div>
                        <div class="text-[11px] text-slate-500">Single passwords burn 1 request each (max 3). Try replacing <code>"password"</code> with a JSON array <code>[...]</code>, or use the tester on the right!</div>
                        ${banner ? `<div class="p-2 rounded border ${banner.kind === 'diff' ? 'bg-amber-50 border-amber-400 text-amber-950' : 'bg-rose-50 border-rose-200 text-rose-800'}">${escapeHtml(banner.msg)}</div>` : ''}
                        <textarea data-in="jsonBody" rows="4" class="w-full p-2.5 rounded-lg border border-slate-300 bg-white font-mono text-[11px] text-slate-900">${escapeHtml(uVal && uVal.startsWith('{') ? uVal : JSON.stringify({ username: meta.user, password: pVal || '123456' }, null, 2))}</textarea>
                        <button type="button" data-act="sendJson" class="w-full py-2 rounded-lg bg-amber-800 hover:bg-amber-700 text-amber-50 font-bold text-xs">Send JSON POST /login</button>
                    </div>`;
                this.ui.page.querySelector('[data-act="sendJson"]').onclick = () => {
                    const body = this.ui.page.querySelector('[data-in="jsonBody"]').value.trim();
                    const res = lab.simulate(body);
                    let parsed = null;
                    try { parsed = JSON.parse(body); } catch (_) {}
                    const isArr = parsed && Array.isArray(parsed.password);
                    if (!res.isTarget && !isArr) jsonReqUsed += 1;
                    if (!isArr && jsonReqUsed >= 3) {
                        history.unshift({ user: parsed?.username || 'json', status: '403 Blocked', msg: '3-request limit hit!', bytes: 92, timing: '4 ms' });
                        renderObs();
                        renderStore(body, '', '', { kind: 'miss', msg: '403 Rate limit reached after 3 single-string requests! Use a JSON array [...] instead.' });
                        return;
                    }
                    if (res.isTarget) {
                        signedInUser = parsed?.username || meta.user;
                        history.unshift({ user: signedInUser, status: '302 Found', msg: 'JSON login succeeded!', bytes: 248, timing: '44 ms', isWin: true });
                        renderObs();
                        renderStore();
                        onSubmitPayload(body);
                        return;
                    }
                    history.unshift({ user: parsed?.username || 'json', status: '200 OK', msg: isArr ? 'Array tested (none matched)' : 'Invalid password', bytes: 144, timing: '36 ms' });
                    renderObs();
                    renderStore(body, '', '', { kind: 'miss', msg: `Response: Invalid password (${jsonReqUsed}/3 HTTP limit used)` });
                    onSubmitPayload(body);
                };
                return;
            }

            let nextXffIdx = Math.max(1, Number((xffVal || '').split('.').pop()) || 1);
            const curXffFails = userFails[xffVal] || 0;

            this.ui.address.textContent = 'https://bean-counter.cafe/login';
            this.ui.page.innerHTML = `
                ${cafeHeader(mode === 'ip-reset' ? `IP Strikes: ${ipStrikes}/3` : mode === 'timing-xff' ? `XFF Strikes: ${curXffFails}/3` : 'Customer Portal')}
                <div class="p-4 space-y-3 text-xs">
                    <div>
                        <div class="font-extrabold text-slate-900 text-base">Sign in to Bean Counter Store</div>
                        <div class="text-slate-500 text-[11px]">${isEnumMode ? 'Click each of the 5 candidate names to test responses' : `Signing into ${meta.user}`}</div>
                    </div>

                    ${isEnumMode ? `
                        <div class="flex flex-wrap gap-1.5">
                            ${meta.users.map(name => {
                                const tried = triedUsers.has(name);
                                const isFound = enumeratedUser === name;
                                const isCur = uVal.toLowerCase() === name;
                                const cls = isFound
                                    ? 'bg-amber-100 border-amber-500 text-amber-950 font-bold ring-2 ring-amber-400/50'
                                    : isCur
                                        ? 'bg-slate-900 border-slate-900 text-white font-bold'
                                        : tried
                                            ? 'bg-slate-100 border-slate-300 text-slate-500'
                                            : 'bg-white hover:bg-amber-50 border-slate-300 text-slate-800 font-semibold';
                                return `<button type="button" data-pick="${escapeHtml(name)}" class="px-2.5 py-1 rounded-md border font-mono text-[11px] transition-all ${cls}">${escapeHtml(name)}${isFound ? ' ★' : tried ? ' ✓' : ''}</button>`;
                            }).join('')}
                        </div>` : ''}

                    ${banner ? `<div class="p-2.5 rounded-lg border font-medium ${banner.kind === 'diff' ? 'bg-amber-50 border-amber-400 text-amber-950' : 'bg-rose-50 border-rose-200 text-rose-800'}">${escapeHtml(banner.msg)}</div>` : ''}

                    <form data-act="store-form" class="space-y-2">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <div>
                                <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">Username</label>
                                <input data-in="u" type="text" value="${escapeHtml(uVal)}" autocomplete="off" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900" />
                            </div>
                            <div>
                                <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">${mode === 'timing-xff' ? 'Password (long = slow hash)' : 'Password'}</label>
                                <input data-in="p" type="text" value="${escapeHtml(pVal)}" autocomplete="off" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900" />
                            </div>
                        </div>
                        ${mode === 'timing-xff' ? `
                        <div class="flex items-end gap-2">
                            <div class="flex-1">
                                <label class="block text-[11px] font-semibold text-slate-600 mb-0.5">Proxy Header <code class="text-amber-800">X-Forwarded-For</code> (change before 3/3):</label>
                                <input data-in="xff" type="text" value="${escapeHtml(xffVal)}" autocomplete="off" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-mono text-xs text-slate-900" />
                            </div>
                            <button type="button" data-act="rotIp" class="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-900 font-mono font-bold text-[11px]">↻ Next IP</button>
                        </div>` : ''}
                        <div class="flex flex-wrap gap-2">
                            <button type="submit" class="flex-1 py-2 rounded-lg bg-amber-800 hover:bg-amber-700 text-amber-50 font-bold text-xs">Sign In to Store</button>
                            ${mode === 'account-lock' ? `<button type="button" data-act="burst5" class="px-3 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-900 font-semibold text-xs">Test 5× Rapidly</button>` : ''}
                            ${mode === 'ip-reset' ? `<button type="button" data-act="wiener" class="px-3 py-2 rounded-lg bg-emerald-100 hover:bg-emerald-200 border border-emerald-400 text-emerald-900 font-semibold text-xs">Sign in wiener:peter (Reset Strikes)</button>` : ''}
                        </div>
                        ${mode === 'account-lock' && userFails[meta.user] >= 5 && !acctCooldownCleared ? `<button type="button" data-act="wait60" class="w-full py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs">⏩ Fast-Forward 1-Minute Lockout Cooldown</button>` : ''}
                    </form>
                </div>`;

            const rotBtn = this.ui.page.querySelector('[data-act="rotIp"]');
            if (rotBtn) {
                rotBtn.onclick = () => {
                    nextXffIdx += 1;
                    const xIn = this.ui.page.querySelector('[data-in="xff"]');
                    if (xIn) xIn.value = `198.51.100.${nextXffIdx}`;
                    renderStore(
                        this.ui.page.querySelector('[data-in="u"]')?.value || uVal,
                        this.ui.page.querySelector('[data-in="p"]')?.value || pVal,
                        `198.51.100.${nextXffIdx}`,
                        { kind: 'diff', msg: `Switched X-Forwarded-For to 198.51.100.${nextXffIdx} (fresh 0/3 limit!).` }
                    );
                };
            }

            this.ui.page.querySelectorAll('[data-pick]').forEach(btn => {
                btn.onclick = () => {
                    const name = btn.dataset.pick;
                    const curP = this.ui.page.querySelector('[data-in="p"]')?.value || pVal;
                    const curX = this.ui.page.querySelector('[data-in="xff"]')?.value || xffVal;
                    renderStore(name, curP, curX, banner);
                };
            });

            const runAttempt = (u, pw, xff = '', burst = 1) => {
                const lower = u.toLowerCase();
                if (isEnumMode && meta.users.includes(lower)) triedUsers.add(lower);

                if (mode === 'ip-reset' && lower === 'wiener' && pw === 'peter') {
                    ipStrikes = 0;
                    ipLocked = false;
                    history.unshift({ user: 'wiener (valid)', status: '302 Found', msg: 'Strikes wiped → 0 / 3!', bytes: 192, timing: '32 ms', isDiff: true });
                    renderObs();
                    renderStore(meta.user, pw, xff, { kind: 'diff', msg: 'wiener:peter succeeded! Your IP strike counter reset back to 0 / 3.' });
                    return;
                }

                if (mode === 'ip-reset' && ipLocked) {
                    history.unshift({ user: lower, status: '403 Blocked', msg: 'IP Locked (3 strikes)', bytes: 88, timing: '4 ms' });
                    renderObs();
                    renderStore(u, pw, xff, { kind: 'miss', msg: '403 IP temporarily banned after 3 misses! Sign in as wiener:peter or enable interleaving.' });
                    return;
                }

                const payload = mode === 'timing-xff' && xff ? `username=${u}&password=${pw} | X-Forwarded-For: ${xff}` : `username=${u}&password=${pw}`;
                const res = lab.simulate(payload);

                if (res.isTarget) {
                    signedInUser = lower;
                    history.unshift({ user: lower, status: '302 Found', msg: 'Welcome back (Session Issued)', bytes: 248, timing: '44 ms', isWin: true });
                    renderObs();
                    renderStore();
                    onSubmitPayload(payload);
                    return;
                }

                const isValidUser = lower === meta.user;
                if (mode === 'account-lock') {
                    if (isValidUser && !acctCooldownCleared) userFails[lower] = (userFails[lower] || 0) + burst;
                    const lockedNow = isValidUser && !acctCooldownCleared && userFails[lower] >= 5;
                    if (lockedNow) enumeratedUser = lower;
                    const msg = lockedNow ? 'Too many incorrect attempts (Locked 1 min!)' : 'Invalid username or password';
                    history.unshift({ user: `${u}${burst > 1 ? ' (×5)' : ''}`, status: '200 OK', msg, bytes: lockedNow ? 198 : 142, timing: '34 ms', isDiff: lockedNow });
                    if (lockedNow) this.ui.bfTarget.value = lower;
                    renderObs();
                    renderStore(u, pw, xff, { kind: lockedNow ? 'diff' : 'miss', msg: `Server replied: "${msg}"` });
                    onSubmitPayload(payload);
                    return;
                }

                if (mode === 'timing-xff') {
                    userFails[xff] = (userFails[xff] || 0) + 1;
                    if (userFails[xff] > 3) {
                        history.unshift({ user: `${u} [${xff}]`, status: '403 Blocked', msg: `IP ${xff} hit 3 misses!`, bytes: 90, timing: '3 ms' });
                        renderObs();
                        renderStore(u, pw, xff, { kind: 'miss', msg: `IP ${xff} blocked after 3 misses! Edit X-Forwarded-For to continue.` });
                        return;
                    }
                    const slowMs = isValidUser ? (pw.length >= 16 ? 820 : 195) : 12;
                    if (isValidUser && pw.length >= 16) {
                        enumeratedUser = lower;
                        this.ui.bfTarget.value = lower;
                    }
                    history.unshift({ user: `${u} [${xff}]`, status: '200 OK', msg: 'Invalid username or password', bytes: 142, timing: `${slowMs} ms`, isDiff: slowMs > 500 });
                    renderObs();
                    renderStore(u, pw, xff, { kind: slowMs > 500 ? 'diff' : 'miss', msg: `Reply took ${slowMs} ms — "${slowMs > 500 ? 'Noticeable hash delay!' : 'Fast exit'}"` });
                    onSubmitPayload(payload);
                    return;
                }

                if (mode === 'ip-reset') {
                    ipStrikes += 1;
                    if (ipStrikes >= 3) ipLocked = true;
                }

                const bytes = mode === 'subtle-diff' ? (isValidUser ? 142 : 143) : (isValidUser ? 148 : 146);
                const msg = mode === 'subtle-diff'
                    ? (isValidUser ? 'Invalid username or password' : 'Invalid username or password.')
                    : (isValidUser ? 'Incorrect password' : 'Invalid username');

                if (isValidUser) {
                    enumeratedUser = lower;
                    this.ui.bfTarget.value = lower;
                }
                history.unshift({ user: u, status: '200 OK', msg, bytes, timing: '36 ms', isDiff: isValidUser && isEnumMode });
                renderObs();
                renderStore(u, pw, xff, {
                    kind: isValidUser && isEnumMode ? 'diff' : 'miss',
                    msg: `Server replied: "${msg}" (${bytes} B)`
                });
                onSubmitPayload(payload);
            };

            this.ui.page.querySelector('[data-act="store-form"]').onsubmit = (e) => {
                e.preventDefault();
                const u = this.ui.page.querySelector('[data-in="u"]').value.trim();
                const pw = this.ui.page.querySelector('[data-in="p"]').value;
                const xff = this.ui.page.querySelector('[data-in="xff"]')?.value.trim() || '';
                if (u) runAttempt(u, pw, xff, 1);
            };

            const b5 = this.ui.page.querySelector('[data-act="burst5"]');
            if (b5) b5.onclick = () => {
                const u = this.ui.page.querySelector('[data-in="u"]').value.trim();
                if (u) runAttempt(u, 'wrong', '', 5);
            };
            const wBtn = this.ui.page.querySelector('[data-act="wiener"]');
            if (wBtn) wBtn.onclick = () => runAttempt('wiener', 'peter');
            const waitBtn = this.ui.page.querySelector('[data-act="wait60"]');
            if (waitBtn) waitBtn.onclick = () => {
                acctCooldownCleared = true;
                renderStore(enumeratedUser || meta.user, '');
            };
        };

        const renderObs = () => {
            this.ui.obsBadge.textContent = isEnumMode ? `${triedUsers.size} / ${meta.users.length} tested` : `${history.length} tries`;
            if (history.length === 0) return;
            this.ui.obsRows.innerHTML = history.slice(0, 8).map(row => `
                <div class="py-1.5 px-2 rounded flex items-center justify-between gap-2 ${row.isWin ? 'bg-emerald-950/60 text-emerald-300' : row.isDiff ? 'bg-amber-950/50 text-amber-200 font-bold' : 'text-slate-300'}">
                    <span class="truncate">${escapeHtml(row.user)}</span>
                    <span class="shrink-0 text-right">${escapeHtml(row.status)} · "${escapeHtml(row.msg)}" · ${row.bytes} B · ${row.timing}</span>
                </div>`).join('');
        };

        host.querySelector('[data-act="brute"]').onclick = () => {
            if (runningBrute) return;
            const target = this.ui.bfTarget.value.trim().toLowerCase() || meta.user;
            this.ui.termLog.innerHTML = '';

            if (isEnumMode && target !== meta.user) {
                mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                    lines: [[`[*] Testing "${target}"...`, 'text-slate-400'], [`[!] "${target}" was not the enumerated customer account. Check all 5 names first!`, 'text-rose-400']],
                    secret: '', finishMsg: '', onDone: () => { runningBrute = false; }
                });
                return;
            }
            if (mode === 'timing-xff' && !this.ui.chkXff?.checked) {
                mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                    lines: [
                        ['[✗] Attempt 1..3 failed.', 'text-slate-400'],
                        ['[!] 403 Blocked by IP limit! Enable "Rotate X-Forwarded-For IP header" above and retry.', 'text-rose-400']
                    ],
                    secret: '', finishMsg: '', onDone: () => { runningBrute = false; }
                });
                return;
            }
            if (mode === 'ip-reset' && !this.ui.chkInterleave?.checked) {
                mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                    lines: [
                        ['[✗] Guess 1: "123456" (Strike 1/3)', 'text-slate-400'],
                        ['[✗] Guess 2: "welcome1" (Strike 2/3)', 'text-slate-400'],
                        ['[!] Strike 3/3 LOCKED! Enable "Sign in as wiener:peter after every 2 guesses" above and retry.', 'text-rose-400']
                    ],
                    secret: '', finishMsg: '', onDone: () => { runningBrute = false; }
                });
                return;
            }
            if (mode === 'account-lock' && !acctCooldownCleared && userFails[meta.user] >= 5) {
                mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                    lines: [['[!] Account is currently locked! Click "Fast-Forward 1-Minute Lockout Cooldown" on the store first.', 'text-amber-300']],
                    secret: '', finishMsg: '', onDone: () => { runningBrute = false; }
                });
                return;
            }

            runningBrute = true;
            const misses = (meta.wordlist || ['123456', 'welcome1', 'password', 'mocha99']).filter(w => w !== meta.pass).slice(0, 4);
            const lines = misses.map((w, i) => {
                if (mode === 'ip-reset' && i % 2 === 1) return [`[↻] Resetting strikes via wiener:peter ✓ (0/3) after ${w}`, 'text-cyan-300'];
                if (mode === 'timing-xff') return [`[✗] [XFF 10.0.0.${i + 2}] ${target}:${w} → 200 miss`, 'text-slate-400'];
                if (mode === 'json-array') return [`[1 HTTP Req] Checking candidate "${w}" in JSON list...`, 'text-slate-400'];
                return [`[✗] Trying ${target}:${w} → mismatch`, 'text-slate-400'];
            });
            lines.push([`[+] MATCH FOUND FOR "${target}"!`, 'text-emerald-300 font-bold']);

            const revealedSecret = isJsonMode ? JSON.stringify({ username: target, password: [misses[0], meta.pass, misses[1]] }) : meta.pass;
            this.ui.crackedLabel.textContent = isJsonMode
                ? 'Paste this JSON Array Payload into Storefront & Press Send:'
                : 'Recovered Password — Type into Store Login:';
            if (isJsonMode) this.ui.bigPass.className = 'text-xs sm:text-sm font-mono font-bold text-emerald-300 break-all select-all';

            mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                lines,
                secret: revealedSecret,
                finishMsg: isJsonMode
                    ? '[*] Paste the JSON array payload into the Store JSON editor and press Send JSON POST /login!'
                    : `[*] Enter "${target}" + the password above in Store Login and click Sign In!`,
                onDone: () => { runningBrute = false; }
            });
        };

        renderStore();
    }
}

// =====================================================================
// Archetype B (Labs 2, 9, 13): Multi-Step / 2FA Interactive Storefront
// =====================================================================
export class TwoFactorStoreWorkbench {
    constructor(host, onSubmitPayload, lab) {
        const mode = lab.workbenchMode || 'simple-skip';
        const target = mode === 'cookie-verify' ? { user: 'carlos', otp: '7391' } : mode === 'session-cycle' ? { user: 'carlos', otp: '6190' } : { user: 'carlos', step1Pass: 'montoya' };
        let step1Done = false;
        let currentCookie = '';
        let currentRoute = '/login';
        let otpTries = 0;
        let solved = false;
        let running = false;

        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div class="lg:col-span-6 flex flex-col gap-3">
                    <div class="rounded-xl border border-slate-700 overflow-hidden bg-white shadow-xl flex flex-col">
                        <div class="bg-slate-200 px-3 py-2 flex items-center gap-2 border-b border-slate-300">
                            <span class="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                            <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                            <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                            <div class="flex-1 flex items-center bg-white rounded-md border border-slate-300 px-2 py-0.5 text-xs font-mono text-slate-900">
                                <span class="text-slate-400 select-none">https://bean-counter.cafe</span>
                                <input data-ui="urlPath" type="text" value="/login" class="flex-1 outline-none bg-transparent text-slate-900 font-bold" />
                            </div>
                            <button type="button" data-act="goUrl" class="px-2.5 py-1 rounded bg-slate-800 text-white text-[11px] font-mono font-bold">Go</button>
                        </div>
                        <div class="bg-slate-100 px-3 py-1.5 flex items-center gap-2 border-b border-slate-200 text-[11px] font-mono">
                            <span class="text-slate-500 font-bold">Cookie:</span>
                            <input data-ui="cookieBar" type="text" value="(none yet)" class="flex-1 px-2 py-0.5 rounded bg-white border border-slate-300 text-slate-800 outline-none" />
                        </div>
                        <div data-ui="storeBody" class="min-h-[16rem] text-slate-900 bg-white"></div>
                    </div>
                </div>

                <div class="lg:col-span-6 flex flex-col gap-4">
                    <div class="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                        <div class="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">2FA Session State</div>
                        <p data-ui="stateNote" class="text-xs text-slate-300 leading-relaxed"></p>
                    </div>

                    ${mode === 'simple-skip' ? `
                        <div class="rounded-xl bg-[#030712] border border-cyan-500/40 p-4 space-y-2.5 flex-1">
                            <div class="text-xs font-mono font-bold text-cyan-300">Browser Address Bar Experiment</div>
                            <p class="text-xs text-slate-300 leading-relaxed">Sign into Step 1 on the left using <code class="text-amber-300">carlos</code> / <code class="text-amber-300">montoya</code>. Watch the Cookie bar receive your Step-1 session while the site redirects you to <code class="text-amber-300">/login2</code>—then test what happens if you type a protected account path straight into the editable address bar!</p>
                        </div>` : terminalShell({
                            title: 'otp-tester@sandbox ~/2fa',
                            tag: mode === 'session-cycle' ? 'EXPERT SESSION CYCLE' : 'COOKIE + OTP TEST',
                            targetPlaceholder: 'carlos',
                            btnLabel: '▶ Test 4-Digit Codes',
                            headerExtra: mode === 'session-cycle' ? `
                                <label class="flex items-center gap-2 text-xs text-slate-300 font-mono">
                                    <input type="checkbox" data-ui="chkCycle" class="accent-emerald-500" />
                                    <span>Auto re-run Step 1 (POST /login carlos:montoya) every 2 OTP guesses</span>
                                </label>` : ''
                        })}
                </div>
            </div>
        `);

        this.ui = collectUi(host);
        if (this.ui.bfTarget) this.ui.bfTarget.value = 'carlos';

        const stateMsgs = {
            'simple-skip': 'Sign in Step 1 with carlos:montoya, then inspect the browser URL & Cookie bar.',
            'cookie-verify': 'Sign in as wiener:peter first to inspect the verify cookie on /login2.',
            'session-cycle': 'Step 1 (carlos:montoya) starts an OTP session that destroys itself after 2 wrong codes.'
        };
        this.ui.stateNote.textContent = stateMsgs[mode];

        const drawPage = (err = '') => {
            this.ui.urlPath.value = currentRoute;
            this.ui.cookieBar.value = currentCookie || '(none)';

            if (solved) {
                this.ui.storeBody.innerHTML = `
                    ${cafeHeader('Signed in: carlos ✓')}
                    <div class="p-5 space-y-3 text-xs">
                        <div class="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-400">
                            <div class="text-base font-extrabold text-emerald-900">☕ Welcome to Carlos's Account!</div>
                            <div class="text-emerald-800 mt-1">2FA Lab Solved! Protected account dashboard unlocked cleanly.</div>
                        </div>
                    </div>`;
                return;
            }

            if (currentRoute.startsWith('/my-account')) {
                const ck = this.ui.cookieBar.value;
                const res = lab.simulate(`/my-account | Cookie: ${ck}`);
                if (res.isTarget) {
                    solved = true;
                    drawPage();
                    onSubmitPayload(`/my-account | Cookie: ${ck}`);
                    return;
                }
                currentRoute = '/login';
                this.ui.urlPath.value = '/login';
                drawPage('Redirected to /login — /my-account requires completing Step 2 (/login2).');
                return;
            }

            if (currentRoute.startsWith('/login2')) {
                this.ui.storeBody.innerHTML = `
                    ${cafeHeader('Step 2 · 4-Digit Phone Code')}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="p-2.5 rounded bg-amber-50 border border-amber-300 text-amber-900 font-semibold">Enter the 4-digit SMS code sent to ${escapeHtml(currentCookie.includes('carlos') ? 'carlos' : 'your phone')}:</div>
                        ${err ? `<div class="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800">${escapeHtml(err)}</div>` : ''}
                        <div class="flex gap-2">
                            <input data-in="otp" type="text" maxlength="4" placeholder="0000" class="w-32 px-3 py-2 rounded border border-slate-300 font-mono text-sm text-slate-900" />
                            <button type="button" data-act="verifyOtp" class="px-4 py-2 rounded bg-emerald-700 hover:bg-emerald-600 text-white font-bold">Verify Code</button>
                        </div>
                    </div>`;
                this.ui.storeBody.querySelector('[data-act="verifyOtp"]').onclick = () => {
                    const code = this.ui.storeBody.querySelector('[data-in="otp"]').value.trim();
                    const ck = this.ui.cookieBar.value;
                    if (mode === 'session-cycle') {
                        otpTries += 1;
                        if (code === target.otp && otpTries <= 2) {
                            solved = true;
                            drawPage();
                            onSubmitPayload('RUN:AUTO_CYCLE');
                            return;
                        }
                        if (otpTries >= 2) {
                            otpTries = 0;
                            step1Done = false;
                            currentCookie = '';
                            currentRoute = '/login';
                            drawPage('2 wrong OTP codes! Server destroyed your session and kicked you back to /login.');
                            return;
                        }
                    } else if (mode === 'cookie-verify') {
                        const res = lab.simulate(`/login2 | Cookie: ${ck} | mfa-code=${code}`);
                        if (res.isTarget) {
                            solved = true;
                            drawPage();
                            onSubmitPayload(`/login2 | Cookie: ${ck} | mfa-code=${code}`);
                            return;
                        }
                    }
                    drawPage('Incorrect 4-digit MFA code.');
                };
                return;
            }

            const defU = mode === 'cookie-verify' ? 'wiener' : 'carlos';
            const defP = mode === 'cookie-verify' ? 'peter' : 'montoya';
            this.ui.storeBody.innerHTML = `
                ${cafeHeader('Step 1 · Password Login')}
                <div class="p-4 space-y-2.5 text-xs">
                    <div class="font-bold text-slate-900 text-sm">Sign in (Step 1)</div>
                    ${err ? `<div class="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800">${escapeHtml(err)}</div>` : ''}
                    <div class="grid grid-cols-2 gap-2">
                        <input data-in="u" type="text" value="${defU}" class="px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                        <input data-in="p" type="text" value="${defP}" class="px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                    </div>
                    <button type="button" data-act="step1" class="w-full py-2 rounded bg-amber-800 hover:bg-amber-700 text-white font-bold">Sign in Step 1 →</button>
                </div>`;
            this.ui.storeBody.querySelector('[data-act="step1"]').onclick = () => {
                const u = this.ui.storeBody.querySelector('[data-in="u"]').value.trim().toLowerCase();
                const pw = this.ui.storeBody.querySelector('[data-in="p"]').value;
                if ((u === 'carlos' && pw === 'montoya') || (u === 'wiener' && pw === 'peter')) {
                    step1Done = true;
                    otpTries = 0;
                    currentCookie = mode === 'cookie-verify' ? `verify=${u}` : `session=${u}_step1`;
                    currentRoute = '/login2';
                    this.ui.stateNote.textContent = mode === 'simple-skip'
                        ? `Step 1 issued "${currentCookie}" and sent you to /login2. Now test what the editable URL bar lets you open directly!`
                        : mode === 'cookie-verify'
                            ? `Now on /login2 with "${currentCookie}". Notice the Cookie bar is editable right under the URL bar!`
                            : 'Active /login2 session ready! Try checking codes below (resets cleanly after 2 misses).';
                    drawPage();
                } else {
                    drawPage('Invalid credentials.');
                }
            };
        };

        host.querySelector('[data-act="goUrl"]').onclick = () => {
            currentRoute = this.ui.urlPath.value.trim() || '/login';
            currentCookie = this.ui.cookieBar.value.trim();
            drawPage();
        };

        const bruteBtn = host.querySelector('[data-act="brute"]');
        if (bruteBtn) {
            bruteBtn.onclick = () => {
                if (running) return;
                const ck = this.ui.cookieBar.value.trim();
                this.ui.termLog.innerHTML = '';

                if (mode === 'cookie-verify' && !ck.includes('verify=carlos')) {
                    mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                        lines: [['[!] Cookie bar currently holds verify=wiener! Edit the Cookie bar to verify=carlos and press Go on /login2 first.', 'text-amber-300']],
                        secret: '', finishMsg: '', onDone: () => { running = false; }
                    });
                    return;
                }
                if (mode === 'session-cycle' && !this.ui.chkCycle?.checked) {
                    mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                        lines: [
                            ['[✗] Code 1111 → wrong (Attempt 1/2)', 'text-slate-400'],
                            ['[✗] Code 2222 → wrong (Attempt 2/2)', 'text-slate-400'],
                            ['[!] 302 Session Terminated! Enable "Auto re-run Step 1" above and retry.', 'text-rose-400']
                        ],
                        secret: '', finishMsg: '', onDone: () => { running = false; }
                    });
                    return;
                }
                running = true;
                const lines = mode === 'session-cycle'
                    ? [
                        ['[↻] Batch 1 (POST /login carlos:montoya) → test 0000, 1111', 'text-cyan-300'],
                        ['[↻] Batch 2 (POST /login carlos:montoya) → test 2222, 3333', 'text-cyan-300'],
                        ['[+] Batch 3 → CODE MATCHED ON /login2!', 'text-emerald-300 font-bold']
                    ]
                    : [
                        ['[✗] /login2 Cookie: verify=carlos | mfa-code=0000', 'text-slate-400'],
                        ['[✗] /login2 Cookie: verify=carlos | mfa-code=1234', 'text-slate-400'],
                        ['[+] /login2 → 302 CODE MATCHED FOR CARLOS!', 'text-emerald-300 font-bold']
                    ];
                this.ui.crackedLabel.textContent = 'Recovered 4-Digit Code — Type into /login2 & Verify:';
                mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                    lines,
                    secret: target.otp,
                    finishMsg: '[*] Enter the 4-digit code into the /login2 box on the left and click Verify Code!',
                    onDone: () => { running = false; }
                });
            };
        }

        drawPage();
    }
}

// =====================================================================
// Archetype C (Labs 3, 10, 11, 12): Reset Recovery & Cookie Forger
// =====================================================================
export class RecoveryAndCookieWorkbench {
    constructor(host, onSubmitPayload, lab) {
        const mode = lab.workbenchMode || 'reset-unbound';
        const carlosCookie = makeStayLoggedInCookie('carlos', mode === 'offline-md5' ? 'espresso' : 'letmein');
        const wienerCookie = makeStayLoggedInCookie('wiener', 'peter');
        let tokenInInbox = false;
        let resetLinkClicked = false;
        let poisonedToLog = false;
        let solved = false;
        let running = false;

        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div class="lg:col-span-6 flex flex-col gap-3">
                    <div class="rounded-xl border border-slate-700 overflow-hidden bg-white shadow-xl flex flex-col">
                        <div class="bg-slate-200 px-3 py-2 flex items-center gap-2 border-b border-slate-300 text-xs font-mono text-slate-900">
                            <span class="w-2.5 h-2.5 rounded-full bg-rose-400"></span>
                            <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                            <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
                            <span data-ui="addr" class="ml-1 font-bold truncate"></span>
                        </div>
                        <div data-ui="storeBody" class="min-h-[16rem] text-slate-900 bg-white"></div>
                    </div>
                </div>

                <div class="lg:col-span-6 flex flex-col gap-4">
                    <div class="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5">
                        <div class="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300" data-ui="sideTitle"></div>
                        <div data-ui="sidePanel" class="text-xs font-mono space-y-2 text-slate-300"></div>
                    </div>

                    ${(mode === 'offline-md5' || mode === 'cookie-forge') ? terminalShell({
                        title: mode === 'offline-md5' ? 'md5-matcher@sandbox ~/crack' : 'cookie-builder@sandbox ~/forge',
                        tag: mode === 'offline-md5' ? 'BASE64 + MD5' : 'FORGE COOKIE',
                        targetPlaceholder: mode === 'offline-md5' ? md5Hex('espresso') : 'carlos',
                        btnLabel: mode === 'offline-md5' ? '▶ Match MD5 Password' : '▶ Forge Candidate Cookies'
                    }) : `
                        <div class="rounded-xl bg-[#030712] border border-cyan-500/40 p-4 space-y-2 flex-1">
                            <div class="text-xs font-mono font-bold text-cyan-300">Request Field / Header Guide</div>
                            <p data-ui="guideTxt" class="text-xs text-slate-300 leading-relaxed"></p>
                        </div>`}
                </div>
            </div>
        `);

        this.ui = collectUi(host);
        if (this.ui.bfTarget) this.ui.bfTarget.value = mode === 'offline-md5' ? md5Hex('espresso') : 'carlos';

        const draw = (banner = '') => {
            if (solved) {
                this.ui.addr.textContent = 'https://bean-counter.cafe/my-account';
                this.ui.storeBody.innerHTML = `
                    ${cafeHeader('Challenge Complete ✓')}
                    <div class="p-5 space-y-3 text-xs">
                        <div class="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-400">
                            <div class="text-base font-extrabold text-emerald-900">☕ Lab Solved!</div>
                            <div class="text-emerald-800 mt-1">You verified the recovery/cookie flaw cleanly inside Bean Counter Cafe.</div>
                        </div>
                    </div>`;
                return;
            }

            if (mode === 'reset-unbound') {
                this.ui.addr.textContent = resetLinkClicked
                    ? 'https://bean-counter.cafe/forgot-password?temp-forgot-password-token=tk_wiener_8842'
                    : 'https://bean-counter.cafe/forgot-password';
                this.ui.sideTitle.textContent = "Wiener's Email Inbox";
                this.ui.guideTxt.textContent = 'Step 1: Send a password reset email for "wiener". Step 2: Click the delivered reset link inside Wiener\'s Inbox. Step 3: Inspect the Set New Password form and test which customer account it saves onto!';
                this.ui.sidePanel.innerHTML = tokenInInbox
                    ? `<div class="p-3 rounded-xl bg-slate-900 border border-cyan-500/40 space-y-2 text-xs">
                           <div class="font-bold text-white">Bean Counter Password Reset</div>
                           <div class="font-mono text-[11px] text-cyan-300 break-all">https://bean-counter.cafe/forgot-password?token=tk_wiener_8842</div>
                           <button type="button" data-act="openReset" class="px-3 py-1.5 rounded bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold">${resetLinkClicked ? 'Opened in Browser ✓' : 'Open Reset Link →'}</button>
                       </div>`
                    : '<div class="text-slate-500 italic">Empty inbox — submit Forgot Password for wiener on the left first.</div>';

                if (!tokenInInbox) {
                    this.ui.storeBody.innerHTML = `
                        ${cafeHeader('Password Reset')}
                        <div class="p-4 space-y-3 text-xs">
                            <div class="font-bold text-slate-900 text-sm">Forgot your password?</div>
                            <div>
                                <label class="block text-[11px] text-slate-500 mb-1">Username</label>
                                <input data-in="u" type="text" value="wiener" class="w-full px-3 py-2 rounded border border-slate-300 font-mono text-slate-900" />
                            </div>
                            <button type="button" data-act="req" class="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Send Reset Email</button>
                        </div>`;
                    this.ui.storeBody.querySelector('[data-act="req"]').onclick = () => {
                        tokenInInbox = true;
                        resetLinkClicked = false;
                        onSubmitPayload('action=request&username=wiener');
                        draw();
                    };
                } else if (!resetLinkClicked) {
                    this.ui.storeBody.innerHTML = `
                        ${cafeHeader('Password Reset')}
                        <div class="p-4 space-y-3 text-xs">
                            <div class="font-bold text-slate-900 text-sm">Forgot your password?</div>
                            <div class="p-2.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-medium">✓ Reset email sent! Click the reset link inside Wiener\'s Email Inbox on the right to open the password form.</div>
                        </div>`;
                    this.ui.sidePanel.querySelector('[data-act="openReset"]').onclick = () => {
                        resetLinkClicked = true;
                        draw();
                    };
                } else {
                    this.ui.storeBody.innerHTML = `
                        ${cafeHeader('Set New Password')}
                        <div class="p-4 space-y-2.5 text-xs">
                            ${banner ? `<div class="p-2 rounded bg-amber-50 border border-amber-300 text-amber-900">${escapeHtml(banner)}</div>` : ''}
                            <div>
                                <label class="block text-[11px] text-slate-600 font-semibold">New password</label>
                                <input data-in="pw1" type="text" value="espresso99" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                            </div>
                            <div>
                                <label class="block text-[11px] text-slate-600 font-semibold">Confirm new password</label>
                                <input data-in="pw2" type="text" value="espresso99" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                            </div>
                            <div class="p-2 rounded bg-slate-100 border border-slate-300 space-y-1.5">
                                <div class="text-[10px] font-mono font-bold text-slate-600">Hidden Fields Submitted With Form:</div>
                                <div class="grid grid-cols-2 gap-1.5">
                                    <div><label class="block text-[10px] text-slate-500 font-mono">username:</label><input data-in="u" type="text" value="wiener" class="w-full px-2 py-1 rounded border border-slate-300 bg-white font-mono text-[11px] text-slate-900" /></div>
                                    <div><label class="block text-[10px] text-slate-500 font-mono">token:</label><input data-in="tok" type="text" value="tk_wiener_8842" class="w-full px-2 py-1 rounded border border-slate-300 bg-white font-mono text-[11px] text-slate-900" /></div>
                                </div>
                            </div>
                            <button type="button" data-act="saveRst" class="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold">Save New Password</button>
                        </div>`;
                    this.ui.storeBody.querySelector('[data-act="saveRst"]').onclick = () => {
                        const u = this.ui.storeBody.querySelector('[data-in="u"]').value.trim();
                        const tok = this.ui.storeBody.querySelector('[data-in="tok"]').value.trim();
                        const pw1 = this.ui.storeBody.querySelector('[data-in="pw1"]').value;
                        const pw2 = this.ui.storeBody.querySelector('[data-in="pw2"]').value;
                        const p = `action=reset&temp-forgot-password-token=${tok}&username=${u}&new-password-1=${pw1}&new-password-2=${pw2}`;
                        const res = lab.simulate(p);
                        if (res.isTarget) { solved = true; draw(); onSubmitPayload(p); }
                        else draw(pw1 !== pw2 ? 'Both new-password fields must match.' : `Updated ${u}'s own password cleanly—inspect the hidden username field before saving!`);
                    };
                }
                return;
            }

            if (mode === 'reset-poison') {
                this.ui.addr.textContent = 'https://bean-counter.cafe/forgot-password';
                this.ui.sideTitle.textContent = 'Attacker Collector Log';
                this.ui.guideTxt.textContent = 'Attach X-Forwarded-Host pointing to "attacker-log.bean-counter.cafe" while requesting a reset for carlos. When carlos clicks his poisoned link, read his leaked token from the Log and redeem it!';
                this.ui.sidePanel.innerHTML = poisonedToLog
                    ? `<div class="p-2.5 rounded bg-rose-950/50 border border-rose-500/40 text-amber-200">📡 Captured click from carlos!<br><span class="text-emerald-300 font-bold">temp-forgot-password-token=tk_carlos_9120</span></div>`
                    : '<div class="text-slate-500 italic">Listening for incoming token clicks...</div>';
                this.ui.storeBody.innerHTML = `
                    ${cafeHeader('Recovery Mailer')}
                    <div class="p-4 space-y-2.5 text-xs">
                        ${banner ? `<div class="p-2 rounded bg-amber-50 border border-amber-300 text-amber-900">${escapeHtml(banner)}</div>` : ''}
                        <div class="grid grid-cols-2 gap-2">
                            <div><label class="block text-[10px] text-slate-500">Username</label><input data-in="u" type="text" value="wiener" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" /></div>
                            <div><label class="block text-[10px] text-slate-500">X-Forwarded-Host header</label><input data-in="xfh" type="text" value="bean-counter.cafe" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" /></div>
                        </div>
                        <button type="button" data-act="sendRst" class="w-full py-2 rounded bg-amber-800 text-white font-bold">Send Reset Email</button>
                        <div class="pt-2 border-t border-slate-200 flex gap-2">
                            <input data-in="tokRedeem" type="text" placeholder="Captured reset token..." class="flex-1 px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                            <button type="button" data-act="redeem" class="px-3 py-1.5 rounded bg-emerald-700 text-white font-bold">Reset Password</button>
                        </div>
                    </div>`;
                this.ui.storeBody.querySelector('[data-act="sendRst"]').onclick = () => {
                    const u = this.ui.storeBody.querySelector('[data-in="u"]').value.trim();
                    const xfh = this.ui.storeBody.querySelector('[data-in="xfh"]').value.trim();
                    const p = `username=${u} | X-Forwarded-Host: ${xfh}`;
                    onSubmitPayload(p);
                    if (u.toLowerCase() === 'carlos' && xfh && !xfh.includes('bean-counter.cafe') || xfh.includes('attacker-log')) {
                        poisonedToLog = true;
                        draw('Poisoned reset sent! Check the Attacker Collector Log for carlos\'s token.');
                    } else {
                        draw(`Mail sent to ${u} using host https://${xfh}`);
                    }
                };
                this.ui.storeBody.querySelector('[data-act="redeem"]').onclick = () => {
                    const tk = this.ui.storeBody.querySelector('[data-in="tokRedeem"]').value.trim();
                    const p = `temp-forgot-password-token=${tk}&new-password-1=espresso&new-password-2=espresso`;
                    if (lab.simulate(p).isTarget) { solved = true; draw(); onSubmitPayload(p); }
                    else draw('Invalid reset token.');
                };
                return;
            }

            // offline-md5 (Lab 10) or cookie-forge (Lab 12)
            this.ui.addr.textContent = mode === 'offline-md5' ? 'https://bean-counter.cafe/my-account/delete' : 'https://bean-counter.cafe/my-account';
            this.ui.sideTitle.textContent = mode === 'offline-md5' ? 'Attacker Collector Log (Captured Cookie)' : 'Your Wiener Stay-Logged-In Cookie';
            const captured = mode === 'offline-md5' ? carlosCookie : wienerCookie;
            this.ui.sidePanel.innerHTML = `
                <div class="p-2.5 rounded bg-slate-900 border border-slate-700 break-all text-amber-300">stay-logged-in=${escapeHtml(captured)}</div>
                <button type="button" data-act="decode" class="px-3 py-1.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs">Base64 Unpack Cookie</button>
                <div data-ui="unpackedTxt" class="text-emerald-300"></div>`;
            this.ui.sidePanel.querySelector('[data-act="decode"]').onclick = () => {
                host.querySelector('[data-ui="unpackedTxt"]').textContent = `Decoded → "${fromBase64(captured)}"`;
            };

            if (mode === 'offline-md5') {
                this.ui.storeBody.innerHTML = `
                    ${cafeHeader('Delete Carlos Account')}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="font-bold text-slate-900 text-sm">Confirm Password to Delete Carlos</div>
                        ${banner ? `<div class="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800">${escapeHtml(banner)}</div>` : ''}
                        <input data-in="pwDel" type="text" placeholder="Enter carlos's cracked password..." class="w-full px-3 py-2 rounded border border-slate-300 font-mono text-slate-900" />
                        <button type="button" data-act="delBtn" class="w-full py-2 rounded bg-rose-700 hover:bg-rose-600 text-white font-bold">Delete Account (carlos)</button>
                    </div>`;
                this.ui.storeBody.querySelector('[data-act="delBtn"]').onclick = () => {
                    const pw = this.ui.storeBody.querySelector('[data-in="pwDel"]').value;
                    const p = `/my-account/delete | username=carlos&password=${pw}`;
                    if (lab.simulate(p).isTarget) { solved = true; draw(); onSubmitPayload(p); }
                    else draw('Incorrect password for carlos.');
                };
            } else {
                this.ui.storeBody.innerHTML = `
                    ${cafeHeader('Cookie Auto-Login')}
                    <div class="p-4 space-y-3 text-xs">
                        <div class="font-bold text-slate-900 text-sm">Send stay-logged-in Cookie to /my-account</div>
                        ${banner ? `<div class="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800">${escapeHtml(banner)}</div>` : ''}
                        <input data-in="forgedCk" type="text" value="${escapeHtml(wienerCookie)}" class="w-full px-3 py-2 rounded border border-slate-300 font-mono text-slate-900" />
                        <button type="button" data-act="enterCk" class="w-full py-2 rounded bg-amber-800 text-white font-bold">Open /my-account with Cookie</button>
                    </div>`;
                this.ui.storeBody.querySelector('[data-act="enterCk"]').onclick = () => {
                    const ck = this.ui.storeBody.querySelector('[data-in="forgedCk"]').value.trim();
                    const p = `/my-account | Cookie: stay-logged-in=${ck}`;
                    if (lab.simulate(p).isTarget) { solved = true; draw(); onSubmitPayload(p); }
                    else draw('Signed in as wiener or invalid cookie — forge carlos\'s valid stay-logged-in cookie!');
                };
            }

            const bruteBtn = host.querySelector('[data-act="brute"]');
            if (bruteBtn) {
                bruteBtn.onclick = () => {
                    if (running) return;
                    running = true;
                    this.ui.termLog.innerHTML = '';
                    const isOffline = mode === 'offline-md5';
                    const secret = isOffline ? 'espresso' : carlosCookie;
                    const lines = isOffline
                        ? [['[*] Matching wordlist digests against MD5 offline...', 'text-cyan-300'], ['[✗] md5("123456") != hash', 'text-slate-400'], ['[+] md5("espresso") MATCHED!', 'text-emerald-300 font-bold']]
                        : [['[*] Forging Base64("carlos:" + md5(word))...', 'text-cyan-300'], ['[✗] 200 miss: 123456', 'text-slate-400'], ['[+] COOKIE MATCHED FOR CARLOS!', 'text-emerald-300 font-bold']];
                    this.ui.crackedLabel.textContent = isOffline ? 'Cracked Password — Enter in Store:' : 'Forged Stay-Logged-In Cookie — Paste Left:';
                    if (!isOffline) this.ui.bigPass.className = 'text-xs sm:text-sm font-mono font-bold text-emerald-300 break-all select-all';
                    mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                        lines, secret,
                        finishMsg: '[*] Use the recovered value on the left to complete the lab!',
                        onDone: () => { running = false; }
                    });
                };
            }
        };

        draw();
    }
}

// =====================================================================
// Archetype D (Lab 14 Finale): Profile Change-Password Validation Oracle
// =====================================================================
export class ChangePasswordOracleWorkbench {
    constructor(host, onSubmitPayload, lab) {
        let onLoginScreen = false;
        let solved = false;
        let running = false;

        host.innerHTML = simBox(`
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div class="lg:col-span-6 flex flex-col gap-3">
                    ${browserWindow('https://bean-counter.cafe/my-account/change-password', 'min-h-[21rem]')}
                </div>
                <div class="lg:col-span-6 flex flex-col gap-4">
                    <div class="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2">
                        <div class="text-xs font-mono font-bold uppercase tracking-wider text-cyan-300">Change-Password Gate Feedback</div>
                        <p data-ui="oracleHint" class="text-xs text-slate-300">Signed in as wiener. Try setting username=carlos with mismatching new passwords to observe Gate 1 vs Gate 2 errors!</p>
                    </div>
                    ${terminalShell({
                        title: 'oracle-scanner@sandbox ~/finale',
                        tag: 'VALIDATION ORACLE',
                        targetPlaceholder: 'carlos',
                        btnLabel: '▶ Scan With Mismatch Oracle'
                    })}
                </div>
            </div>
        `);

        this.ui = collectUi(host);
        this.ui.bfTarget.value = 'carlos';

        const draw = (msg = '') => {
            if (solved) {
                this.ui.address.textContent = 'https://bean-counter.cafe/store';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Signed in: carlos ✓')}
                    <div class="p-5 space-y-3 text-xs">
                        <div class="p-4 rounded-xl bg-emerald-50 border-2 border-emerald-400">
                            <div class="text-base font-extrabold text-emerald-900">☕ Grand Finale Solved!</div>
                            <div class="text-emerald-800 mt-1">You uncovered Carlos's password safely via the mismatch oracle and signed straight into Bean Counter Cafe!</div>
                        </div>
                    </div>`;
                return;
            }

            if (onLoginScreen) {
                this.ui.address.textContent = 'https://bean-counter.cafe/login';
                this.ui.page.innerHTML = `
                    ${cafeHeader('Sign in to Store')}
                    <div class="p-4 space-y-2.5 text-xs">
                        <button type="button" data-act="backChg" class="text-[11px] text-cyan-700 underline">← Back to Profile Change-Password</button>
                        ${msg ? `<div class="p-2 rounded bg-rose-50 border border-rose-200 text-rose-800">${escapeHtml(msg)}</div>` : ''}
                        <input data-in="u" type="text" value="carlos" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                        <input data-in="p" type="text" placeholder="Carlos's discovered password..." class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" />
                        <button type="button" data-act="doLogin" class="w-full py-2 rounded bg-amber-800 text-white font-bold">Sign In as Carlos</button>
                    </div>`;
                this.ui.page.querySelector('[data-act="backChg"]').onclick = () => { onLoginScreen = false; draw(); };
                this.ui.page.querySelector('[data-act="doLogin"]').onclick = () => {
                    const u = this.ui.page.querySelector('[data-in="u"]').value.trim();
                    const p = this.ui.page.querySelector('[data-in="p"]').value;
                    if (u.toLowerCase() === 'carlos' && p === 'roast2026') {
                        solved = true;
                        draw();
                        onSubmitPayload('RUN:CHGPW:carlos');
                    } else {
                        draw('Incorrect password for carlos.');
                    }
                };
                return;
            }

            this.ui.address.textContent = 'https://bean-counter.cafe/my-account/change-password';
            this.ui.page.innerHTML = `
                ${cafeHeader('Profile (wiener)')}
                <div class="p-4 space-y-2 text-xs">
                    <div class="flex justify-between items-center">
                        <span class="font-bold text-slate-900">Change Password</span>
                        <button type="button" data-act="goLogin" class="text-[11px] text-emerald-700 font-bold underline">Go to Store Login →</button>
                    </div>
                    ${msg ? `<div class="p-2 rounded bg-amber-50 border border-amber-300 text-amber-950 font-semibold">${escapeHtml(msg)}</div>` : ''}
                    <input data-in="u" type="text" value="carlos" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" placeholder="username" />
                    <input data-in="cur" type="text" value="espresso" class="w-full px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" placeholder="current-password" />
                    <div class="grid grid-cols-2 gap-2">
                        <input data-in="n1" type="text" value="aaa" class="px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" placeholder="new-password-1" />
                        <input data-in="n2" type="text" value="bbb" class="px-2.5 py-1.5 rounded border border-slate-300 font-mono text-slate-900" placeholder="new-password-2" />
                    </div>
                    <button type="button" data-act="subChg" class="w-full py-2 rounded bg-amber-800 text-white font-bold">Submit Change Password</button>
                </div>`;
            this.ui.page.querySelector('[data-act="goLogin"]').onclick = () => { onLoginScreen = true; draw(); };
            this.ui.page.querySelector('[data-act="subChg"]').onclick = () => {
                const u = this.ui.page.querySelector('[data-in="u"]').value.trim();
                const cur = this.ui.page.querySelector('[data-in="cur"]').value;
                const n1 = this.ui.page.querySelector('[data-in="n1"]').value;
                const n2 = this.ui.page.querySelector('[data-in="n2"]').value;
                if (u.toLowerCase() === 'carlos' && cur === 'roast2026' && n1 !== n2) {
                    draw('400: "New passwords do not match" — Gate 1 PASSED without altering password!');
                } else {
                    draw('400: "Current password is incorrect"');
                }
            };
        };

        host.querySelector('[data-act="brute"]').onclick = () => {
            if (running) return;
            running = true;
            this.ui.termLog.innerHTML = '';
            mountRevealTerminal(host, this.ui.termLog, this.ui.crackedBox, this.ui.bigPass, {
                lines: [
                    ['[*] Sending carlos + new1=a != new2=b across candidates...', 'text-cyan-300'],
                    ['[✗] cur="123456"   → "Current password is incorrect"', 'text-slate-400'],
                    ['[✗] cur="espresso" → "Current password is incorrect"', 'text-slate-400'],
                    ['[+] cur="roast2026" → "New passwords do not match" (ORACLE HIT!)', 'text-emerald-300 font-bold']
                ],
                secret: 'roast2026',
                finishMsg: '[*] Switch to "Go to Store Login →" on the left and sign in as carlos!',
                onDone: () => { running = false; }
            });
        };

        draw();
    }
}
