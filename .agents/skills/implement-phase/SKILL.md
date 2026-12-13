---
name: implement-phase
description: Implement one user-approved MAI backlog item (P0.x, M1.01, M2.05a, ...) from docs/plan.md, with verification, a progress update and a phase report. Use when asked to implement, build, start or continue a phase, milestone task or backlog item in this repository.
---

# Implement one approved backlog item

## 1. Confirm the task is approved
1. Open `docs/progress.md`. Find the task ID the user named.
2. If its status isn't `approved …` or `in progress`, **stop** and ask the user to approve it. Don't start unapproved work, even if it looks small.
3. Check that every dependency listed for the task in `docs/plan.md` §11–§12 is `done`. If one isn't, stop and say which.
4. If the task is marked ✂ and hasn't been split yet, propose the split (a/b/c, each ≤ ~150 changed lines or ~4 files) and wait for approval.

## 2. Explore before writing
- Read `AGENTS.md`, plan §1–§2, and the plan sections the task touches.
- Read the existing code in the affected packages and follow its patterns, naming and folder layout.
- Check installed versions (`package.json`, lockfile) before using any API. Don't guess APIs.
- List the files you'll create or modify. If any isn't covered by the plan's task row, or a new npm package is needed, **stop and ask**.

## 3. Implement
- Keep to the task's scope: minimal diff, no drive-by refactors.
- `packages/core` stays pure (no I/O).
- Validate every boundary with Zod.
- Bug fixes: write a failing test first, show it failing, then fix.
- Never weaken or skip tests to get green.
- No TODOs or stubs presented as done; call them out explicitly.

## 4. Verify (run, don't assume)
```powershell
npm run build
npm run lint
npm test
```
Run them for the touched workspaces at minimum (use `-w <workspace>`), and the full suite before reporting. No new warnings. Never run live provider tests unless the user explicitly asked in this conversation (`MAI_LIVE=1`).

## 5. Record
- `docs/progress.md`: set the status to `done YYYY-MM-DD` (or `blocked (reason)`), then add an evidence entry using the template there.
- If a decision was made or changed, add a row to `docs/requirements-log.md` §3 and, if it's architectural, an ADR in `docs/decisions/`.
- If commands changed (for example after M1.01), update the Commands section of `AGENTS.md`.

## 6. Report and stop
End with the phase report format from `AGENTS.md`. Suggest a Conventional Commit message. **Don't commit or push unless the user asks.** Don't start the next task.
