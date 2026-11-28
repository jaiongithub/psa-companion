# PSA Companion — Team Standards, Architecture & Module Pipeline

**PortSwigger Academy Companion (PSA Companion)** is a beginner-first, 100% client-side interactive cybersecurity learning platform. Every agent (Orchestrator, Instructional Designer, Motion Graphics Animator, UX/UI Designer, Web Developer, Simulation Designer, Security Reviewer, QA Lead / Instructional Quality Reviewer, and Learner Evaluator) MUST follow these standards strictly.

---

## 1. Non-Negotiable Architecture & Safety Rules

1. **100% Client-Side Static Frontend:** Pure ES modules, HTML, Tailwind CSS, SVG/SMIL/Canvas/JS animations. Zero backend server, database, or external API dependencies.
2. **Deterministic, Safe Simulation:** Simulate vulnerable behavior deterministically in JavaScript (`src/engines/`). Never execute real OS commands, live exploits, or outbound attacks.
3. **Git Branch Protection:** Never commit to or merge into `main` without explicit Product Owner approval. Develop on feature branches and verify locally (`http://localhost:8080/`).
4. **Real Browser Verification & Zero-Cache Local Dev:** Every UI, animation, simulation, and quiz flow must be verified in a live browser (`http://localhost:8080/` served with `Cache-Control: no-store` + cache-busted ES imports on JS edits). If Chrome DevTools MCP cannot connect, agents MUST verify the live rendered DOM via headless browser inspection (`msedge.exe --headless --dump-dom`) across multiple labs—never mark UI verification passed from static checks alone.

---

## 2. Design & Pedagogical Standard (Beginner-First Blueprint)

The audience consists of **absolute beginners**. Enforce **gradual cognitive load**—never overwhelm learners on first contact.

### A. Dedicated Foundations Page (`learn.html`)
* **Build Foundations First:** Everything a beginner needs to understand *before* attempting labs belongs cleanly organized on `learn.html` (dedicated to the active module).
* **Plain English & Human Headings:** Avoid intimidating academic jargon (e.g., never *"Core Mental Models & Invariants"*). Start by explaining what the vulnerability actually is in simple, everyday words.
* **Sequential Vertical Flow:** Present *"How the system works normally"* and *"What goes wrong (the vulnerability)"* as two separate sequential sections—never cram contrasting mechanics into dense 2-column boxes.
* **Visuals Speak for Themselves:** Pair each concept with a dedicated motion graphic and interactive sandbox. Omit redundant *"How to read this diagram"* legend boxes when the SVG itself is self-explanatory.
* **Conceptual Prevention + Inline Code Comments:** Teach defensive architecture conceptually (e.g., Safe Perimeter / Geofence) alongside clean code comparisons with clear inline comments inside the snippet—not disconnected line-by-line prose walls.
* **No Premature Bypass Spoilers:** Do **not** dump advanced filter-bypass tricks on the general `learn.html` page; teach those just-in-time inside the exact lab where the student meets that filter.

### B. Lab Cockpit (`module.html`)
* **Natural Vertical Scrolling:** Do not trap content inside `100vh`. Organize each lab cleanly into progressive vertical stages:
  1. **Hero & Narrative Companion Story Card**
  2. **Stage 1: Lab-Specific Vulnerability Breakdown, Analogy, 3 Tactical Bullets & Annotated Backend Code** (orient the learner *before* they touch payloads)
  3. **Stage 2: Interactive Exploit Sandbox, Live Packet Pipeline, System State Tree & HTTP Response**
  4. **Stage 3: 2-Question Randomized Concept Quiz & PortSwigger Launchpad**
* **Scalable Unified Navigation:** Use ONE unified, searchable header Lab Picker dropdown (`[ ‹ Prev ] [ Lab XX ▾ ] [ Next › ]`) that scales cleanly to 30+ labs. Never add competing lab rails, dot steppers, or extra drawers.
* **Narrative Continuity ("Defender vs. Attacker" Chronicles):** Bridge every lab as a continuous story (*"After you breached Lab 1, the devs panicked and added Filter X... they think they're safe, haha—let's see what they missed"*).
* **Reactive Animated Companion ("Byte") & Explicit Lab Objective:** Include our animated cyber-robot companion with mood states (`briefing`, `solved`, `blocked`) that clearly states the lab's **`objective`** upfront (`🎯 OBJECTIVE:`), reacts to learner probes, and never falls back to identical constant text across labs.
* **Module Completion Celebration:** Clearing all labs triggers a joyful celebration modal with canvas confetti, crowned companion animation, and mastery metrics.

---

## 3. Mandatory Module Delivery Pipeline (Approval Gates Enforced)

For every new module, **no building starts until the full plan passes Gate 1**:

1. **Phase 1 — Research & Zero-Assumption Grilling:**
   * Research the PortSwigger Web Security Academy topic and all its labs.
   * Use the `grill-me` skill (`/.agents/skills/grill-me/SKILL.md`) with the Product Owner to settle scope, lab count, learning prerequisites, analogies, and trade-offs without guessing.
2. **Phase 2 — Full Content & Architecture Blueprint:**
   * **Instructional Designer** drafts the complete module plan: `learn.html` section outline (for absolute beginners, gradual load), analogies, motion graphic specs, lab-by-lab story progression, simulation models, quiz pools, and **justifies any new open-source skills** needed by the team.
3. **GATE 1 — QA Lead & Orchestrator Plan Approval:**
   * **QA Lead (`instructional-reviewer`)**, **Security Reviewer (`security-reviewer`)**, and the **Orchestrator** review and approve the full blueprint for beginner accessibility, gradual overload, PortSwigger alignment, and technical accuracy.
4. **Phase 3 — Coordinated Build:**
   * Once Gate 1 is approved: **Motion Graphics Animator**, **Simulation Designer**, **UX/UI Designer**, and **Web Developer** build `learn.html` content, SVGs/animations, `module.config.js`, `arena.config.js`, and cockpit integrations strictly from the approved plan.
5. **Phase 4 — Verification & Beginner Simulation:**
   * **Security Reviewer** audits protocol/code accuracy.
   * **QA Lead (`instructional-reviewer`)** verifies alignment with the approved plan and quiz transferability.
   * **Naive Learner (`learner-evaluator`)** walks through `learn.html` → Labs → Playground cold without developer notes and reports any jargon, confusion, or friction.
   * **Browser Verifier** tests live interactions locally (`http://localhost:8080/`).
6. **GATE 2 — Product Owner Sign-Off:**
   * Present local preview to Product Owner before merging to `main`.
