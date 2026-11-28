/**
 * Exploit Playground Configuration: Access Control Vulnerabilities
 * Contains 3 progressive unassisted real-world simulation targets testing practical authorization breakout skills.
 */

export const arenaScenarios = [
    {
        id: 'ac-target-1',
        stage: 'TARGET 01',
        name: 'HealthPulse Patient Portal',
        domain: 'portal.healthpulse-clinic.internal',
        method: 'GET',
        endpointPrefix: '/api/v1/patient/records?patient_id=',
        defaultInput: '1004',
        baseDir: '/var/data/medical_records/',
        targetFile: 'FLAG{HEALTHPULSE_IDOR_HIPAA_BREACH_8812}',
        missionText: 'Audit this healthcare patient portal. Authenticated as ordinary patient "wiener" (Patient ID: 1004), locate the administrative head physician "carlos" (Patient ID: 1001) and exfiltrate their private patient record containing the secret flag.',
        hintText: 'Inspect the patient_id parameter in the URL. There is no server-side check ensuring the requested ID belongs to the authenticated session. Change patient_id=1004 to patient_id=1001.',
        fs: {
            '1004': 'Patient: Peter Wiener | DOB: 1988-04-12 | Condition: Seasonal Allergies | Rx: Cetirizine 10mg',
            '1001': 'Patient: Dr. Carlos Montalban (VIP/Admin) | Medical Record Flag: FLAG{HEALTHPULSE_IDOR_HIPAA_BREACH_8812} | Note: Access strictly restricted to Chief Medical Officer.'
        },
        evaluate: (rawInput) => {
            const trimmed = String(rawInput || '').trim();

            if (trimmed === '1001' || /patient_id=1001/.test(trimmed)) {
                return {
                    blocked: false,
                    canonical: 'FLAG{HEALTHPULSE_IDOR_HIPAA_BREACH_8812}',
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "status": "success",\n  "patient_id": 1001,\n  "name": "Dr. Carlos Montalban",\n  "role": "Chief Medical Officer",\n  "records": {\n    "diagnosis": "Executive Health Evaluation",\n    "vip_token": "FLAG{HEALTHPULSE_IDOR_HIPAA_BREACH_8812}",\n    "restricted_notes": "Authorized medical clearance granted."\n  }\n}'
                };
            }

            if (trimmed === '1002') {
                return {
                    blocked: false,
                    canonical: 'patient_1002',
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "patient_id": 1002,\n  "name": "Alice Jenkins",\n  "records": "Routine checkup - Normal vitals."\n}'
                };
            }

            if (trimmed === '1003') {
                return {
                    blocked: false,
                    canonical: 'patient_1003',
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "patient_id": 1003,\n  "name": "Bob Vance",\n  "records": "Cardiology consult - Stable."\n}'
                };
            }

            if (trimmed === '1004' || /patient_id=1004/.test(trimmed)) {
                return {
                    blocked: false,
                    canonical: 'normal',
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "patient_id": 1004,\n  "name": "Peter Wiener",\n  "role": "Standard Patient",\n  "records": {\n    "condition": "Seasonal Allergies",\n    "prescription": "Cetirizine 10mg daily"\n  }\n}'
                };
            }

            return {
                blocked: true,
                canonical: 'not_found',
                output: 'HTTP/1.1 404 Not Found\nContent-Type: application/json\n\n{\n  "error": "RecordNotFound",\n  "message": "No patient record found for requested ID."\n}'
            };
        }
    },
    {
        id: 'ac-target-2',
        stage: 'TARGET 02',
        name: 'CorpNexus Cloud Admin',
        domain: 'iam.corpnexus.internal',
        method: 'POST',
        endpointPrefix: '/api/user/profile?action=update&data=',
        defaultInput: '{"username":"wiener","email":"wiener@corpnexus.internal"}',
        baseDir: '/iam/accounts/',
        targetFile: 'FLAG{CORPNEXUS_MASS_ASSIGN_ELEVATE_4491}',
        missionText: 'CorpNexus allows users to update their profile through a REST API. The backend object-relational mapper directly binds JSON keys to the internal User model without an attribute allowlist (Mass Assignment). Inject administrative role parameters to elevate Wiener to Admin and trigger the Carlos account termination flag.',
        hintText: 'Add "role":"admin" or "role_id":1 or "is_admin":true to the JSON payload (e.g. {"username":"wiener","email":"wiener@corpnexus.internal","role":"admin"}).',
        fs: {
            '/iam/accounts/wiener': 'User: wiener | Role: standard_user',
            '/iam/accounts/admin': 'FLAG{CORPNEXUS_MASS_ASSIGN_ELEVATE_4491}'
        },
        evaluate: (rawInput) => {
            const str = String(rawInput || '');
            let parsed = null;
            try {
                parsed = JSON.parse(str);
            } catch (e) {
                // Check if string contains raw parameter assignment
                if (/(?:role|role_id|is_admin|admin)["':\s]*(?:admin|true|1)/i.test(str)) {
                    parsed = { role: 'admin' };
                }
            }

            const isElevated = parsed && (
                parsed.role === 'admin' ||
                parsed.role === 'administrator' ||
                parsed.role_id === 1 ||
                parsed.role_id === '1' ||
                parsed.is_admin === true ||
                parsed.admin === true ||
                parsed.isAdmin === true
            );

            if (isElevated) {
                return {
                    blocked: false,
                    canonical: 'FLAG{CORPNEXUS_MASS_ASSIGN_ELEVATE_4491}',
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "status": "profile_updated",\n  "user": "wiener",\n  "role": "admin",\n  "privileges": ["USER_MANAGE", "USER_DELETE", "TENANT_PURGE"],\n  "admin_session_unlocked": true,\n  "audit_flag": "FLAG{CORPNEXUS_MASS_ASSIGN_ELEVATE_4491}",\n  "message": "Elevated to Administrator. Carlos account successfully purged."\n}'
                };
            }

            return {
                blocked: false,
                canonical: 'normal',
                output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "status": "profile_updated",\n  "user": "wiener",\n  "role": "standard_user",\n  "email": "wiener@corpnexus.internal",\n  "message": "User profile successfully saved."\n}'
            };
        }
    },
    {
        id: 'ac-target-3',
        stage: 'TARGET 03',
        name: 'FinVault Wire Transfer Gateway',
        domain: 'gateway.finvault-bank.internal',
        method: 'POST',
        endpointPrefix: '/wire/transfer/execute?',
        defaultInput: 'step=1&action=initiate&recipient=wiener&amount=100',
        baseDir: '/finvault/core/',
        targetFile: 'FLAG{FINVAULT_MULTISTEP_ROUTING_BYPASS_7723}',
        missionText: 'FinVault processes wire transfers via a multi-step workflow: Step 1 (Initiate) enforces role permissions, but Step 2 (Execute/Confirm) erroneously assumes that anyone reaching it was already verified in Step 1. Jump directly to step 2 with confirmation flags to execute an unauthorized wire transfer from carlos to wiener.',
        hintText: 'Supply step=2&action=confirm&confirmed=true or execute the confirmation step directly with recipient=wiener&confirmed=true.',
        fs: {
            '/finvault/core/vault.db': 'FLAG{FINVAULT_MULTISTEP_ROUTING_BYPASS_7723}'
        },
        evaluate: (rawInput) => {
            const str = String(rawInput || '');
            const hasStep2 = /step=2/.test(str) || /action=confirm/.test(str) || /confirmed=true/.test(str);
            const hasExecute = /action=execute/.test(str) || /confirm/.test(str);

            if (hasStep2) {
                return {
                    blocked: false,
                    canonical: 'FLAG{FINVAULT_MULTISTEP_ROUTING_BYPASS_7723}',
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "status": "wire_transfer_completed",\n  "transaction_id": "TXN-90281-CONFIRMED",\n  "source_account": "carlos_corporate_treasury",\n  "destination": "wiener_savings",\n  "amount": 500000,\n  "authorization_step": "STEP_2_CONFIRMED",\n  "flag": "FLAG{FINVAULT_MULTISTEP_ROUTING_BYPASS_7723}",\n  "notice": "Bypass Successful: Step 2 lacked session role verification!"\n}'
                };
            }

            if (/step=1/.test(str)) {
                return {
                    blocked: false,
                    canonical: 'normal',
                    output: 'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\n  "status": "pending_confirmation",\n  "step": 1,\n  "next_action": "POST /wire/transfer/execute with step=2&action=confirm",\n  "message": "Initial transfer request staged."\n}'
                };
            }

            return {
                blocked: true,
                canonical: 'invalid_step',
                output: 'HTTP/1.1 400 Bad Request\nContent-Type: application/json\n\n{\n  "error": "InvalidWorkflowState",\n  "message": "Workflow step must be specified."\n}'
            };
        }
    }
];
