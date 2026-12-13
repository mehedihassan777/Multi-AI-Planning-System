# AGENTS.md: Instructions for AI agents working on this repository

This file is the **single source of agent instructions** for this repo. Codex reads it directly; Claude Code reads it through `CLAUDE.md`. Keep it short and current.

## What this repo is

**MAI (Multi-AI Planning System):** a local Windows tool that lets OpenAI Codex and Claude Code independently analyze a feature request, discuss, resolve disagreements with evidence, and produce a validated implementation plan. The MVP is **planning-only**.

- Design: [`docs/plan.md`](docs/plan.md) (v2.0). Read §1–§2 before any task and the sections your task touches.
- What's approved and done: [`docs/progress.md`](docs/progress.md)
- Requirements, decisions, open questions: [`docs/requirements-log.md`](docs/requirements-log.md)
- ADRs: [`docs/decisions/`](docs/decisions/)
- `docs/history/` holds superseded plans. Read them only for background; never edit them.

## Hard rules (never break these)

1. **Approved work only.** Implement only a task the user has approved in `docs/progress.md`. Nothing is approved by default. Stop after that task and report.
2. **No paid usage.** Never add, read or use API keys (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `CODEX_API_KEY`), buy credits, enable extra usage or add paid services. MAI code must never fall back to paid APIs.
3. **No credential handling.** Never read, copy, log or commit provider token stores (`~/.codex/auth.json`, Claude credentials, `CLAUDE_CODE_OAUTH_TOKEN`), `.env*` files or real secrets. Use placeholders.
4. **Provider compliance.** MAI only spawns the user's own unmodified `claude` and `codex` binaries. Never use `--bare` or any flag listed as forbidden in `docs/plan.md` §4.4. Never automate chatgpt.com or claude.ai web UIs.
5. **No fabrication.** Never simulate another model's output, approval or test results. Label every claim *ran*, *read* or *not checked*.
6. **No target-repo writes.** MAI must never modify the repositories it analyzes. Tests use synthetic repos and fake providers only.
7. **Live AI calls need permission.** Tests and scripts that call a real provider are opt-in (`MAI_LIVE=1`) and run only when the user says so, on synthetic data.
8. **Ask before** adding or upgrading any npm package, changing CI or security configuration, deleting files, rewriting git history, or doing anything destructive.
9. **Git:** don't commit or push unless the user asks. Use Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`), imperative mood, subject ≤ 72 chars, one backlog item per commit.

## How to work on a task

Use the repo skills (they hold the detailed steps):

| Skill | Use when |
|---|---|
| `implement-phase` | Implementing an approved backlog item (P0.x, M1.01, …) |
| `review-phase` | Reviewing another agent's change for a backlog item before commit |
| `provider-adapter` | Touching anything under `packages/providers/` or CLI invocation |
| `cli-capability-check` | Verifying installed CLI versions/flags, recording fixtures, Phase 0, CLI upgrades |

Short version: **explore → confirm scope → implement one item (≤ ~150 changed lines or ~4 files) → verify (build, lint, test) → update `docs/progress.md` → phase report → stop.**

If the task needs a file, dependency or approach that the plan doesn't cover, **stop and ask**. Don't improvise architecture.

## Tech stack and conventions (from plan §3)

- TypeScript `strict`, Node 26, npm workspaces (`package-lock.json`, so npm only). No `any`: use `unknown` + narrowing. Avoid the non-null `!`.
- Zod validates every boundary: model output, API input, files read from disk.
- `packages/core` is pure: no I/O, no `Date.now()` or randomness without injection.
- Child processes: `spawn` with an argument array, `shell: false`, prompt on stdin, allow-listed environment. Never build a command string.
- Fastify + SSE for the API; bind `127.0.0.1` only.
- Angular: standalone components, `inject()`, signals/`computed()`, `input()`/`output()`, built-in control flow, OnPush. Generate files with `ng generate`.
- Tests: Vitest; names like `reduce_whenConsentRevoked_blocksDispatch`; Arrange-Act-Assert. Mock only external boundaries (CLIs, filesystem roots, clock).
- Small functions, early returns. Comments explain *why*. No commented-out code, no TODO presented as done.
- Minimal diff: follow existing patterns; no drive-by refactors.

## Commands

The workspace isn't scaffolded yet (M1.01). Once it exists:

```powershell
npm ci
npm run build
npm run lint
npm test
```

Update this section when M1.01 lands.

## Phase report (end every task with this)

- **Summary:** what changed, files touched, suggested commit message.
- **Flow as built:** 3–6 steps with `file:line` references.
- **Read these yourself:** the 1–3 riskiest hunks.
- **Self-review:** re-read the full `git diff`; list anything outside the approved task.
- **Evidence:** each claim labelled *ran* (command + result), *read*, or *not checked*.
- **Test coverage:** what each new test proves; which paths have no test.
- **Progress:** the `docs/progress.md` row and evidence entry you updated.
