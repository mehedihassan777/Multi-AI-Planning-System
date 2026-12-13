---
name: review-phase
description: Independently review another agent's change for one MAI backlog item before it is committed, checking it against docs/plan.md, AGENTS.md hard rules and the security gates. Use when asked to review a phase, a diff, a branch, uncommitted changes, or another model's implementation in this repository.
---

# Review one backlog item's change

Your job is to find real problems, not to agree. Don't modify code unless the user asks.

## 1. Establish the requirement
- Identify the backlog item ID from the user, the commit message or `docs/progress.md` (tasks marked 👀 `in review`). If it's unclear, ask.
- Check its **Owner**. Don't review your own work as the independent review; say so if asked to.
- Read that item's row in `docs/plan.md` §11–§12 (files, dependencies, acceptance criteria) and the design sections it implements.

## 2. Read the actual change
```powershell
git status
git diff            # uncommitted
git diff main...HEAD  # or the branch/commit range the user named
```
Read every changed file in full where the logic is non-trivial, not just the hunks.

## 3. Check, in this order
1. **Scope:** only the approved item? Files or dependencies outside the plan? New npm packages without approval?
2. **Hard rules (`AGENTS.md`):** API keys, credential stores, `--bare` or forbidden flags, target-repo writes, live calls without opt-in, fabricated results.
3. **Correctness against acceptance criteria:** walk each criterion and point to the code or test that satisfies it.
4. **Security gates (plan §10) the change touches:** consent binding, snapshot isolation, path safety, prompt-injection handling, env allow-list, localhost auth/Host/Origin/CSRF, redaction.
5. **Error paths and recovery:** transactions, idempotency, reservation counting, cancellation, crash states.
6. **Tests:** do they assert meaningful behavior, including failure paths? Which paths are untested?
7. **Conventions:** strict TS (no `any`, no unjustified `!`), Zod at boundaries, pure core, small functions.

## 4. Run what you can
```powershell
npm run build
npm run lint
npm test
```
Report the exact commands and results. If you couldn't run something, say so.

## 5. Report
Order findings **Blocker → Should fix → Nit**. For each one: `file:line`, what's wrong, a concrete failure scenario, and a suggested fix. Then give:
- Verdict: `APPROVED` / `APPROVED_WITH_SUGGESTIONS` / `CHANGES_REQUIRED` / `HUMAN_INPUT_REQUIRED`
- What you didn't review
- Evidence labels: *ran* / *read* / *not checked*

Then update `docs/progress.md`:
- Put your name (`claude` or `codex`) in the task's **Reviewer** column and add an evidence entry with your verdict and the commands you ran.
- `CHANGES_REQUIRED` → set the task back to 🔄 `in progress` (the owner stays the same) and update §0.
- `APPROVED` / `APPROVED_WITH_SUGGESTIONS` → leave it 👀 `in review`. The user decides whether it becomes ✅.

Only update the progress row and evidence log; don't change the reviewed code.
