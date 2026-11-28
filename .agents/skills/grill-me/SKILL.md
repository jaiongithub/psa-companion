---
name: grill-me
description: >-
  Relentless structured interview to eliminate assumptions and stress-test a module plan,
  learning progression, or architectural design before building begins. Adapted from
  mattpocock/skills (MIT License).
---

# Grill Me — Zero-Assumption Planning Protocol

*(Adapted from `mattpocock/skills` — MIT License)*

Use this skill during **Phase 1 / Phase 2** of every new PSA Companion module (or any non-trivial redesign) to align the team and Product Owner before a single file of code or animation is built.

## Core Process

Interview the Product Owner (or Planning Team) relentlessly until you reach a shared understanding with **zero silent assumptions**. Map open choices as a **design tree**, where every decision branches into the decisions that hang off it.

Work the tree in **rounds**:
- The **frontier** is every decision whose prerequisites are already settled—the questions you can ask *now* without guessing at answers you haven't heard yet.
- Ask the whole frontier in one round: number each question (`Q1`, `Q2`, ...) and provide your recommended answer (`➡️ ...`).
- Then wait for the user's answers before computing the next round.

### Question Format

```text
❓ **Q1** - **<question title>**: <question body, including clear options>

➡️ <your recommended answer>

---

❓ **Q2** - **<question title>**: <question body, including clear options>

➡️ <your recommended answer>
```

Word each question so `"yes"` accepts your recommended answer when appropriate.

## PSA Companion Rules for Grilling

1. **Find Facts Yourself:** Never ask the user about facts already in the codebase, PortSwigger Academy curriculum, or existing module files—research those first using tools or subagents. Only bring genuine **product, pedagogical, or trade-off decisions** to the Product Owner.
2. **Respect Prerequisites:** A question whose answer depends on an unresolved choice in this round belongs in a *later* round.
3. **Beginner-First Lens:** Always probe whether any prerequisite concept (HTTP basics, cookies, encoding, SQL syntax, etc.) needs a dedicated beginner-friendly section on `learn.html` before Lab 01 begins.
4. **Stop Condition:** The grilling session is complete only when the decision frontier is empty—every branch of the design tree (scope, `learn.html` sections, motion graphics list, lab-by-lab progression, simulation scope, and required team skills) is settled.
