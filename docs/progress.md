# Progress Checklist (shared by Claude and Codex)

**Both agents read this file before starting any work, and update it when they start, finish, hand over for review or get blocked.** It's the single source of truth for what's approved, who's working on what, and what's done. Task details are in [`plan.md`](plan.md) §11–§12.

## 0. At a glance

| | |
|---|---|
| Current phase | **Phase 0: feasibility checks** (Windows) |
| In review | P0.6, P0.7, P0.9 (owner claude): **codex should review** with the `review-phase` skill |
| In progress | P0.1, P0.8 (claude): blocked on user |
| Next free tasks | None: the rest of Phase 0 waits on the user (below) |
| Waiting on user | `codex login`; OD-2 billing attestation; OD-4 dependencies; OD-5 Codex sandbox; OD-6 macOS/Linux machines; OD-7 CI; confirm plan v2.1 |
| Last updated | 2026-12-14 by claude |

Keep this block current whenever you change a row.

## 1. Rules for both agents

**Legend:** ✅ done · 🔄 in progress · 👀 in review · ⛔ blocked · ⬜ not started

**Status values:** `not approved` → `approved` → `in progress` → `in review` → `done`, or `blocked: <reason>`.

1. **Sync first.** Both agents normally work in this same folder, so edits here are visible at once. If you're working in a separate clone or branch, pull first and ask the user before committing or pushing anything (AGENTS.md rule 9).
2. **Pick only an eligible task:** status `approved`, **Owner** empty, and every ID in **Depends** is ✅. Never take a task with status `not approved`. Ask the user to approve it.
3. **Claim before you write code:** set ⬜ → 🔄, status `in progress`, **Owner** = `claude` or `codex`, **Updated** = today, and update §0. One task per agent at a time.
4. **Never touch a task the other agent owns,** except to add a review (step 6). If a claim looks abandoned, ask the user; don't take it over yourself.
5. **Finish:** after build, lint and tests pass, set 🔄 → 👀, status `in review`, then add an evidence entry in §4. If the user waived review for this task, go straight to step 7.
6. **Review (the other agent):** use the `review-phase` skill. Put your name in **Reviewer** and the verdict in the evidence entry. `CHANGES_REQUIRED` → set the status back to `in progress` for the owner. `APPROVED` / `APPROVED_WITH_SUGGESTIONS` → the user decides on step 7.
7. **Done:** only when the user accepts the task. Then set 👀 → ✅, status `done`, fill in **Commit** once committed, and update §0 and the gates.
8. **Blocked:** ⛔, status `blocked: <reason>`, keep the owner, and list what's needed in §0 "Waiting on user".
9. **Never un-tick ✅** or delete rows. Corrections go in a new evidence entry. Split ✂ tasks into new rows (e.g. M1.02a, M1.02b) before claiming them; the user approves the split.

## 2. Gates

- [x] Plan v2.0 approved by user (2026-12-13)
- [ ] Plan v2.1 cross-platform amendment confirmed by user
- [ ] G0: Phase 0 report approved; provider modes and OD-1 decided
- [ ] G1: Pure core complete
- [ ] G2: Context and consent complete
- [ ] G3: Provider gateway and adapters complete
- [ ] G4: Headless workflow accepted
- [ ] G5: Local web application accepted
- [ ] G6: MVP release approved

## 3. Tasks

### Phase 0: Feasibility checks

| Done | ID | Task | Depends | Status | Owner | Reviewer | Updated | Commit |
|---|---|---|---|---|---|---|---|---|
| ⛔ | P0.1 | CLI versions, executables, auth, billing attestation | — | blocked: waiting on `codex login`, OD-2 | claude | | 2026-12-13 | |
| ⬜ | P0.2 | Codex headless verification | P0.1 | approved | | | | |
| ⬜ | P0.3 | Claude headless verification | P0.1 | approved | | | | |
| ⬜ | P0.4 | Isolation sentinel suite | P0.2, P0.3, OD-5 | approved | | | | |
| ⬜ | P0.5 | Resume and context-change behavior | P0.2, P0.3 | approved | | | | |
| 👀 | P0.6 | Process handling on this OS | — | in review | claude | | 2026-12-13 | |
| 👀 | P0.7 | Error classification fixtures | — | in review | claude | | 2026-12-13 | |
| ⛔ | P0.8 | Toolchain + `node:sqlite` check | OD-4 | blocked: `node:sqlite` PASS; frameworks wait on OD-4 | claude | | 2026-12-13 | |
| 👀 | P0.9 | Manual bundle round trip | — | in review | claude | | 2026-12-13 | |
| ⬜ | P0.10 | Phase 0 report + ADRs | P0.1–P0.9 | approved | | | | |
| ⬜ | P0.11 | macOS capability check | OD-6 | not approved | | | | |
| ⬜ | P0.12 | Linux capability check | OD-6 | not approved | | | | |

### Milestone 1: Foundation and pure core

| Done | ID | Task | Depends | Status | Owner | Reviewer | Updated | Commit |
|---|---|---|---|---|---|---|---|---|
| ⬜ | M1.01 | Workspace scaffold | G0, OD-4 | not approved | | | | |
| ⬜ | M1.02 | Stage schemas ✂ | M1.01 | not approved | | | | |
| ⬜ | M1.03 | Plan schema + task graph | M1.02 | not approved | | | | |
| ⬜ | M1.04 | Markdown renderer + plan hash | M1.03 | not approved | | | | |
| ⬜ | M1.05 | Workflow reducer ✂ | M1.02 | not approved | | | | |
| ⬜ | M1.06 | Decision ledger, termination, budgets ✂ | M1.05, M1.03 | not approved | | | | |
| ⬜ | M1.07 | CI matrix Windows/macOS/Linux | M1.01, OD-7 | not approved | | | | |

### Milestone 2: Persistence and secure context

| Done | ID | Task | Depends | Status | Owner | Reviewer | Updated | Commit |
|---|---|---|---|---|---|---|---|---|
| ⬜ | M2.01 | DB layer + migrations ✂ | G1 | not approved | | | | |
| ⬜ | M2.02 | Projects and repositories | M2.01 | not approved | | | | |
| ⬜ | M2.03 | Path safety + filters | M2.02 | not approved | | | | |
| ⬜ | M2.04 | Committed snapshot + manifest | M2.03 | not approved | | | | |
| ⬜ | M2.05 | Working-copy snapshot ✂ | M2.04 | not approved | | | | |
| ⬜ | M2.06 | Secret scan + guidance relocation | M2.04 | not approved | | | | |
| ⬜ | M2.07 | Text-class attachments | M2.01 | not approved | | | | |
| ⬜ | M2.08 | PDF/DOCX extraction | M2.07, dependency approval | not approved | | | | |
| ⬜ | M2.09 | Consent + evidence | M2.05, M2.06, M2.07 | not approved | | | | |

### Milestone 3: Provider gateway and adapters

| Done | ID | Task | Depends | Status | Owner | Reviewer | Updated | Commit |
|---|---|---|---|---|---|---|---|---|
| ⬜ | M3.01 | Adapter interfaces + registry | M1.02 | not approved | | | | |
| ⬜ | M3.02 | Policy gate ✂ | P0.10, M2.09, M3.01 | not approved | | | | |
| ⬜ | M3.03 | Cross-platform process runner + platform module ✂ | P0.6, M3.01 | not approved | | | | |
| ⬜ | M3.04 | Manual adapter | M2.09, M3.01 | not approved | | | | |
| ⬜ | M3.05 | Codex adapter | M3.02, M3.03 | not approved | | | | |
| ⬜ | M3.06 | Claude adapter | M3.02, M3.03 | not approved | | | | |
| ⬜ | M3.07 | Normalization, redaction, resume | M3.04, M3.05, M3.06 | not approved | | | | |

### Milestone 4: Headless orchestration

| Done | ID | Task | Depends | Status | Owner | Reviewer | Updated | Commit |
|---|---|---|---|---|---|---|---|---|
| ⬜ | M4.01 | Runner, reservations, events ✂ | M2.01, M1.06 | not approved | | | | |
| ⬜ | M4.02 | Prompt loader + templates | M2.09, M1.06 | not approved | | | | |
| ⬜ | M4.03 | Quick mode + `mai plan` | G3, M4.01, M4.02 | not approved | | | | |
| ⬜ | M4.04 | Analysis + discussion ✂ | M4.03 | not approved | | | | |
| ⬜ | M4.05 | Clarification + conflicts | M4.04 | not approved | | | | |
| ⬜ | M4.06 | Synthesis + validation ✂ | M4.05, M1.04 | not approved | | | | |
| ⬜ | M4.07 | Single-AI fallback + roles | M4.06 | not approved | | | | |
| ⬜ | M4.08 | Recovery, controls, export | M4.07 | not approved | | | | |
| ⬜ | M4.09 | Headless acceptance suite | M4.08 | not approved | | | | |

### Milestone 5: Local API and Angular UI

| Done | ID | Task | Depends | Status | Owner | Reviewer | Updated | Commit |
|---|---|---|---|---|---|---|---|---|
| ⬜ | M5.01 | Fastify base + local auth | G4 | not approved | | | | |
| ⬜ | M5.02 | Project, repository, provider, context, consent routes | M5.01 | not approved | | | | |
| ⬜ | M5.03 | Session commands, SSE, questions, conflicts, manual routes ✂ | M5.02 | not approved | | | | |
| ⬜ | M5.04 | Plan, approval, history, export routes | M5.03 | not approved | | | | |
| ⬜ | M5.05 | Angular scaffold + shell | M5.01 | not approved | | | | |
| ⬜ | M5.06 | Projects + Providers/settings pages | M5.02, M5.05 | not approved | | | | |
| ⬜ | M5.07 | New session + context review | M5.06, M5.03 | not approved | | | | |
| ⬜ | M5.08 | Planning workspace + manual panel | M5.07 | not approved | | | | |
| ⬜ | M5.09 | Questions + conflicts UI | M5.08 | not approved | | | | |
| ⬜ | M5.10 | Plan viewer, approval, history, export | M5.04, M5.09 | not approved | | | | |
| ⬜ | M5.11 | Cross-platform start/stop scripts + operations docs | M5.10 | not approved | | | | |

### Milestone 6: Quality assurance and release

| Done | ID | Task | Depends | Status | Owner | Reviewer | Updated | Commit |
|---|---|---|---|---|---|---|---|---|
| ⬜ | M6.01 | Unit + adapter contract coverage | G5 | not approved | | | | |
| ⬜ | M6.02 | Integration + crash/recovery suite | M6.01 | not approved | | | | |
| ⬜ | M6.03 | Security regression suite | M6.01 | not approved | | | | |
| ⬜ | M6.04 | Playwright E2E with fake providers | M6.02, M6.03 | not approved | | | | |
| ⬜ | M6.05 | Opt-in live smoke on synthetic data | M6.04 | not approved | | | | |
| ⬜ | M6.06 | Final docs + release checklist | M6.04, M6.05 | not approved | | | | |

## 4. Evidence log

One entry each time a task goes to review or done, newest first. Never edit an older entry; add a new one.

### Plan rev. `78cc681` ("docs: resolve plan review findings") → checked (2026-12-14, claude)
Commit: `78cc681` (plan only); this follow-up is not committed yet
Ran: `git pull --ff-only origin main` → fast-forward 68b12f2..78cc681, `docs/plan.md` +16/−12
Read/reasoned: four changes (D14 amended, PG-ENV, QV-1, EX-1) are consistent across §2.3, §4.2, §7.1–§7.3, risks, M3.02, M4.03, M4.06, M4.08, AT10, AT16, AT23. Recorded in `docs/requirements-log.md` §2–§3. Follow-up: `provider-adapter` skill invariant 1 updated to the block rule.
Not checked: which agent wrote the commit and the review findings it answers (not recorded); no task row or reviewer was set for it. P0.6, P0.7 and P0.9 still have no reviewer.
Reviewed by: claude (checked the plan change; the user hasn't accepted it yet)

### P0.9: Manual bundle round trip → in review (2026-12-13, claude)
Commit: not committed yet
Ran: `node spike/manual-bundle-check.mjs` → 11/11 PASS, exit 0; wrote `spike/fixtures/manual-bundle-example.md`
Read/reasoned: format and consequences in `docs/phase-0-report.md` §7
Not checked: a real paste into the ChatGPT/Claude web UI; web UI paste-size limits; images; large-repo excerpt selection
Reviewed by: none yet (needs codex)

### P0.7: Error classification fixtures → in review (2026-12-13, claude)
Commit: not committed yet
Ran: logged-out `codex.exe exec` (plain and `--json`) via Node spawn → exit 1, stderr only: "Error: Not logged in. Run `codex login` or set CODEX_API_KEY." Saved as `spike/fixtures/codex-0.177.4-not-logged-in.json`. No model call was possible (no credentials).
Ran: `node spike/error-check.mjs` → 14/14 PASS, exit 0
Read/reasoned: every limit text and the Claude auth text are SYNTHETIC; see `docs/phase-0-report.md` §6
Not checked: real usage-limit or Claude auth-error output; Codex `--json` error events for errors after login; macOS/Linux
Reviewed by: none yet (needs codex)

### P0.6: Process handling on Windows → in review (2026-12-13, claude)
Commit: not committed yet
Ran: `node spike/process-check.mjs` twice → 9 PASS, 1 INFO, exit 0; node process count before/after = 0/0
Read/reasoned: details and design consequences in `docs/phase-0-report.md` §5
Not checked: macOS/Linux (script supports them; P0.11/P0.12 or CI); whether processes started by `codex.exe`/`claude.exe` stay inside Node's job object; graceful (non-forced) shutdown
Reviewed by: none yet (needs codex)

### P0.1 (partial) + P0.8 (partial): Windows inventory, `node:sqlite` (2026-12-13, claude)
Commit: not committed yet
Ran: `Get-Command claude/codex -All`, `--version`, `claude auth status`, `codex login status`, `codex doctor`, `codex sandbox --help`, env-var check → see `docs/phase-0-report.md` §2–§3
Ran: `node spike/sqlite-check.mjs` → 6/6 PASS on Node 26.7.0
Read/reasoned: Codex sandbox needs elevated setup for OS-level isolation (OD-5)
Not checked: any live AI call; billing settings (OD-2); Angular/Fastify on Node 26 (OD-4); macOS/Linux
Reviewed by: none

Template:

```text
### <ID>: <title> (<date>, <claude|codex>)
Commit: <sha or "not committed yet">
Ran: <command> -> <result>
Read/reasoned: <what was checked by reading only>
Not checked: <what wasn't verified>
Reviewed by: <other agent + verdict | user | none>
```
