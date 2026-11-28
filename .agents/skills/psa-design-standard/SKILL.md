---
name: psa-design-standard
description: >-
  Authoritative UI, UX, storytelling, and pedagogical standard for PSA Companion modules.
  Use whenever designing or updating learn.html, module.html, motion graphics, or lab configs.
---

# PSA Companion Design & Pedagogical Standard

This skill captures the validated design standards of **PSA Companion**, distilled from iterative user feedback to guarantee clarity for **absolute beginners**.

## 1. Cognitive Pacing: Gradual Overload Only
* **Zero Heavy Lifting Upfront:** Never throw multi-step exploits, dense RFC tables, or cryptic symbols at a beginner without first establishing the normal baseline behavior in plain English.
* **Learn Page (`learn.html`) = Foundations:**
  * Explain *what the vulnerability actually is* in simple, human terms.
  * Separate *"How the system works normally"* and *"What goes wrong"* into **sequential vertical sections**—never cram them into side-by-side 2-column comparison boxes.
  * Pair every foundational concept with a clean, self-explanatory SVG/SMIL/JS **motion graphic** and/or interactive stepper. Omit redundant *"How to read this visual"* helper boxes.
  * For defense/prevention, teach the **core mental model** (e.g., Safe Perimeter / Geofence) paired with clean vulnerable-vs-secure code blocks that use **clear inline comments** inside the snippet rather than detached line-by-line prose walls.
  * **No premature spoilers:** Keep lab-specific filter bypass tricks off the general theory page unless foundational. Teach them just-in-time inside the relevant lab cockpit.
  * Use plain, welcoming **human titles** (never overly formal jargon like *"Core Mental Models & Invariants"*).

## 2. Lab Cockpit (`module.html`) = Focused Story + Practice
* **Natural Vertical Flow:** Never lock complex educational screens inside `100vh`. Let learners scroll naturally through distinct, uncrowded stages:
  1. **Lab Header & Status** (title, difficulty, hint toggle, readiness pills)
  2. **Narrative Companion Card ("Byte") & Explicit Lab Objective** — Must define `lab.objective` rendered inside `#lab-objective-text` (`🎯 OBJECTIVE:`), plus `storyConnectionBadge` (`Continues from Lab XX Breach →`), Defender Belief, and Byte's reactive briefing. Never display constant fallback strings across labs.
  3. **Stage 1: Lab Context Upfront** — Lab-specific vulnerability summary, everyday analogy, 3 tactical takeaways, and syntax-highlighted simulated backend code.
  4. **Stage 2: Interactive Exploit Sandbox & Live Telemetry** — Request builder, quick-probe chips, live 4-stage packet tracer, system state visualization, and HTTP response inspector.
  5. **Stage 3: 2-Question Concept Check Quiz & PortSwigger Launchpad**.
* **One Unified Scalable Navigator:** Rely solely on the searchable top-header Lab Picker (`[ ‹ Prev ] [ Lab XX ▾ ] [ Next › ]`). Do not add side icon rails, pagination dots, or duplicate lab drawers.

## 3. Narrative Continuity, Companion Persona & Celebration
* **Connected Story Arc (`storyChapter`, `storyTitle`, `storyBridge`, `defenderReaction`):** Connect every lab chronologically to the previous lab as an escalating **Defender vs. Attacker** story (e.g., *"You bypassed their blacklist in Lab 2, so the devs panicked and tried X in Lab 3—here's why they think it's secure..."*).
* **Interactive Companion (`companionDialogue` for `briefing`, `solved`, `blocked`):** Byte, the animated cyber-robot mascot (`assets/motion-graphics/cyber-companion.js`), speaks directly to the student in plain, encouraging language and visibly changes mood/visor when probes succeed or get blocked.
* **Module Completion Celebration:** Completing all labs in a module unlocks a cheerful confetti celebration modal featuring a crowned victory mascot and progress stats.
