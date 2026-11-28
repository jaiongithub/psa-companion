---
name: psa-module-pipeline
description: >-
  End-to-end 6-phase workflow and QA/Orchestrator approval gate protocol for building any new
  PSA Companion vulnerability module. Use whenever starting a new module or major curriculum overhaul.
---

# PSA Companion Module Delivery Pipeline

Every new module follows a strict **Plan-Review-Approve-Build-Verify** pipeline. **No team member may write production module code before Gate 1 approval.**

## Phase 1: Research & Grill
1. Research the target PortSwigger Web Security Academy module and every official lab in it.
2. Invoke `grill-me` (with the Orchestrator) to align with the Product Owner on lab scope, beginner prerequisites, analogies, and simulation boundaries.

## Phase 2: Detailed Module Plan (Instructional Designer Lead)
The **Instructional Designer** (supported by UX/UI, Simulation, and Motion Graphics leads) produces a comprehensive Module Blueprint covering:
1. **Beginner Prerequisite Check:** What foundational concepts an absolute beginner needs before Lab 01, ensuring gradual cognitive load.
2. **Dedicated `learn.html` Outline:** Sequential chapters, plain-English explanations, everyday analogies, and exact motion graphics needed.
3. **Lab-by-Lab Progression:** For each lab: `storyBridge` (connecting from previous lab), `defenderReaction`, `companionDialogue`, lab-specific analogy, annotated backend code model, deterministic simulation rules, and 5-question conceptual quiz pool.
4. **Skill Request & Justification (If Needed):** If any subagent requires a new open-source skill (or existing skill upgrade), they MUST justify *why* it is required for this module and confirm it is open-source / client-safe before installation.

## GATE 1: Mandatory Plan Approval (QA Lead + Orchestrator)
Before building starts:
* **QA Lead (`instructional-reviewer`)** audits the plan against `psa-design-standard` (beginner friendliness, gradual overload, clean `learn.html` separation, non-spoiler bypasses, conceptual quizzes).
* **Security Reviewer (`security-reviewer`)** audits all technical mechanics, HTTP specs, and remediation patterns in the plan.
* **Orchestrator** reviews and approves (or rejects/requests revisions). Only after QA Lead + Orchestrator sign-off does Phase 3 begin.

## Phase 3: Coordinated Build
* **Motion Graphics Animator** builds technically accurate SVG/SMIL/Canvas/HyperFrames components.
* **Simulation Designer** builds deterministic client-side simulation engines & CTF arena scenarios.
* **UX/UI Designer & Web Developer** wire `learn.html`, `module.html`, `module.config.js`, and `arena.config.js` strictly as static frontend code.

## Phase 4: Verification & Cold Learner Audit
1. **Security Reviewer** verifies implemented code, packet traces, and defense snippets.
2. **QA Lead (`instructional-reviewer`)** verifies final module quality against the approved blueprint.
3. **Naive Learner (`learner-evaluator`)** runs through `learn.html` → Labs → Arena cold (without dev notes) and logs any confusion, jargon, or friction.
4. **Browser Verification:** Interactive end-to-end testing in the local browser (`http://localhost:8080/`).

## GATE 2: Product Owner Sign-Off
Present the verified local build on a non-`main` branch. Merge to `main` only after explicit Product Owner approval.
