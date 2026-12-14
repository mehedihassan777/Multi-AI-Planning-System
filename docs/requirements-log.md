# Requirements & Decisions Log

Running record of confirmed requirements, decisions, assumptions and open questions. The full design is in [`plan.md`](plan.md). Update this file whenever the user answers a question or approves a decision. Never delete history: mark superseded entries instead.

Last updated: 2026-12-14

## 1. Confirmed requirements

R01–R19: see [`plan.md` §2.1](plan.md#21-confirmed-user-requirements-mandatory). Source: the user's clarification answers given during ChatGPT's planning rounds, plus the master prompt.

## 2. Plan history

| Version | Author | Date | Status |
|---|---|---|---|
| 1.0 | Claude | 2026-12-13 | Superseded; [`history/claude-plan-v1.0.md`](history/claude-plan-v1.0.md) |
| 1.1 | ChatGPT (consolidates v1.0 + its CR-01–CR-12 review) | 2026-12-13 | Superseded; [`history/chatgpt-plan-v1.1.md`](history/chatgpt-plan-v1.1.md) |
| 2.0 | Claude (reviews v1.1, CL-01–CL-12, combines both) | 2026-12-13 | Approved by user 2026-12-13 |
| 2.1 | Claude (cross-platform amendment after the user changed R02) | 2026-12-13 | **Current; awaiting user confirmation**. ChatGPT has not reviewed v2.0/v2.1 deltas. |
| 2.1 rev. `78cc681` | Pushed to `main` as "docs: resolve plan review findings". Which agent wrote it and which review findings it answers are not recorded. | 2026-12-13 | Applied in place to v2.1 (version label unchanged). Claude checked it on 2026-12-14; see §3 (D14 amended, PG-ENV, QV-1, EX-1). |

## 3. Decisions

| ID | Decision | Status | Date |
|---|---|---|---|
| D01–D15 | See plan §2.3 | Proposed | 2026-12-13 |
| D16 | Relocate target-repo agent instruction files into `_mai/project-guidance/` as untrusted data | Proposed (new in v2.0) | 2026-12-13 |
| D17 | Isolation levels; `APP_ENFORCED` only with an explicit per-provider ADR | Proposed (new in v2.0) | 2026-12-13 |
| — | User accepted all of Claude's v1.0 recommendations (single user, manual fallback, native Windows, local web app, TypeScript, planning-only MVP, caps, acceptance rule, SQLite in app data, deny list) | Accepted; refined by v1.1/v2.0 | 2026-12-13 |
| — | Project repo: `Multi-AI-Planning-System` on GitHub; plan, agent instructions and skills committed | Done | 2026-12-13 |
| — | User approved plan v2.0, including D01–D17 and the caps (ChatGPT review of the v2.0 deltas not requested) | Accepted | 2026-12-13 |
| — | User approved Phase 0 (P0.1–P0.10): synthetic data only, ≤ 8 live calls per provider. Live calls still wait for `codex login` and the OD-2 billing attestation. | Accepted | 2026-12-13 |
| R02 amended | MAI must work on Windows, macOS and Linux (was "native Windows first"). Plan v2.1 §1.3 lists the effects. MVP stays a local app per user. | Requirement change by user | 2026-12-13 |
| D18 | `platform` module owns all OS differences | Proposed (v2.1) | 2026-12-13 |
| D14 amended | Exports are written only outside registered target repos; the web app serves browser downloads (plan §7.3). Was: "user-selected path or browser download". | Proposed (rev. `78cc681`) | 2026-12-13 |
| PG-ENV | A billing-route variable in MAI's environment (even empty) **blocks** automatic dispatch; names only, case-insensitive on Windows; the allow-listed child env is checked separately (plan §4.2 item 2, M3.02, AT16). Was: strip and warn. Effect: a user with an API key set globally must start MAI without it to use automatic mode. | Proposed (rev. `78cc681`) | 2026-12-13 |
| QV-1 | Quick mode can reach `SINGLE_AI_VALIDATED` when a provider other than the author accepts the exact plan hash; fallback may self-review, and either case is disclosed (plan §7.1, §7.2, M4.03, AT10). M4.03 now depends on M1.04. | Proposed (rev. `78cc681`) | 2026-12-13 |
| EX-1 | Export destination check: resolve against canonical target-repo roots before any write; reject symlink, junction and case-variant aliases; fail closed (plan §7.3, M4.08, AT23). | Proposed (rev. `78cc681`) | 2026-12-13 |

## 4. Open decisions

| ID | Question | Owner | Status |
|---|---|---|---|
| OD-1 | Accept `APP_ENFORCED` isolation per provider, use WSL2, or keep that provider manual-only? | User, after Phase 0 | Open |
| OD-2 | Exact subscription tiers; are purchased credits / extra usage disabled on both accounts? | User | Open |
| OD-3 | Which repositories are authorized for sharing with each provider? | User | Open |
| OD-4 | Approve the dependency list (plan §3.3) | User | Open |
| OD-5 | Allow Codex's one-time elevated Windows sandbox setup (admin shell; machine-wide accounts and network rules)? | User | Open |
| OD-6 | Is a macOS and/or Linux machine (or VM) available for P0.11/P0.12? | User | Open |
| OD-7 | Approve a GitHub Actions CI matrix on Windows/macOS/Linux (fake providers only)? | User | Open |

## 5. Verified facts (2026-12-13)

**Local environment (ran):** Claude Code 2.1.334 · Codex CLI 0.177.4 (`codex login status` → Not logged in) · Node 26.7.0 · Git 2.55.0.windows.3 · .NET SDK 10.0.401.

**Claude Code CLI flags present (`claude --help`):** `-p`, `--output-format`, `--json-schema`, `--session-id`, `--resume`, `--no-session-persistence`, `--permission-mode` (acceptEdits, auto, bypassPermissions, manual, dontAsk, plan), `--allowedTools`, `--disallowedTools`, `--setting-sources`, `--strict-mcp-config`, `--mcp-config`, `--bare`, `--fallback-model`; `claude auth status`.

**Codex CLI flags present (`codex exec --help`):** `--json`, `--output-schema`, `-o`, `--sandbox` (read-only, workspace-write, danger-full-access), `-C`, `--ignore-user-config`, `--ignore-rules`, `--skip-git-repo-check`, `--ephemeral`, `--worktree`, `--approve-for-me`; subcommands `resume`, `fork`, `review`.

**Docs:** see plan §4.1 and §15.

## 6. Change log

- 2026-12-13: Repository created; v2.0 plan, agent instructions and skills added.
