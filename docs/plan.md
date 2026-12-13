# Multi-AI Planning System (MAI): Final Combined Execution Plan

| Field | Value |
|---|---|
| Version | **2.1**: combined final baseline + cross-platform amendment (§1.3) |
| Date | 2026-12-13 |
| Inputs | Claude design v1.0 · ChatGPT consolidated plan v1.1 (incl. ChatGPT cross-review CR-01–CR-12) · Claude review of v1.1 (CL-01–CL-12, §1 below) · user clarification answers |
| Review status | Claude has reviewed v1.1 and authored v2.0. **ChatGPT has not reviewed the v2.0 changes** (§1.2). No cross-model consensus on v2.0 is claimed. |
| Implementation status | **Not started.** No production code exists. v2.0 and Phase 0 approved 2026-12-13; Phase 0 in progress. |
| Target | Local Angular + Node.js web app on **Windows, macOS and Linux**; planning-only MVP |
| Cost target | $0 incremental; existing subscriptions only, subject to provider rules and limits |
| Repository | https://github.com/mehedihassan777/Multi-AI-Planning-System |

> **Instructions for any implementing agent:** read [`AGENTS.md`](../AGENTS.md) and this whole file before acting. Work only on the task the user has approved in [`docs/progress.md`](progress.md). Confirmed requirements (§2.1) are mandatory; engineering decisions (§2.3) can be changed only with user approval and an ADR. Never use paid API keys, buy credits, bypass provider rules, fabricate another model's participation, or modify any target repository. If a blocking uncertainty arises, stop and ask the user.

Labels: **[Verified]** checked against docs or local CLI help on 2026-12-13 · **[Proposed]** design decision pending approval · **[Open]** decided by Phase 0 or by the user.

---

## Contents

1. Review reconciliation (how this plan was combined)
2. Requirements, scope and decisions
3. Architecture
4. Subscription integration and zero-cost policy
5. Context, snapshots, attachments and consent
6. Workflow, clarification and collaboration
7. Synthesis, validation and export
8. Persistence, recovery and API
9. User interface
10. Security and privacy gates
11. Phase 0: feasibility spike
12. Implementation backlog (Milestones 1–6)
13. Test matrix and definition of done
14. Risks, rollback and future work
15. Sources and approval

---

## 1. Review reconciliation

### 1.1 What v2.0 takes from each input

| Area | Adopted from | Notes |
|---|---|---|
| Confirmed requirements R01–R19 | ChatGPT v1.1 (from the user's clarification rounds) | Authoritative; overrides both v1.0 and v1.1 defaults |
| Detached, filtered snapshots (not git worktrees); multi-repo; committed and working-copy modes; attachments | ChatGPT v1.1 (CR-01–CR-03, CR-07) | Replaces Claude v1.0's worktree snapshot |
| Consent bound to context hash + provider set | ChatGPT v1.1 (CR-04) | New in v1.1 |
| Fail-closed billing gate (credits exist, so API-key scrubbing alone is not enough) | ChatGPT v1.1 (CR-06) | Corrects Claude v1.0, which said nothing bills automatically |
| Trusted executable resolution, Windows shims, process-tree ownership | ChatGPT v1.1 (CR-08) | |
| Versioned decisions with alternative IDs (not stance strings) | ChatGPT v1.1 (CR-09) | Replaces Claude v1.0's agree/disagree matching |
| Immutable plan hash, validation levels, failed-draft state | ChatGPT v1.1 (CR-10) | |
| Manual adapter as a transport with user attestation | ChatGPT v1.1 (CR-11), Claude v1.0 | |
| Exact CLI flags checked against installed versions | Claude v1.0 + this review (CL-03) | §4.4 |
| Fastify, SSE, `node:sqlite`, pure reducer, npm workspaces | Both | Agreed by both |
| Phase size limit (~150 changed lines or ~4 files per increment) | Claude v1.0 / user's CLAUDE.md | Applied to every backlog item (CL-04) |
| Planning-only MVP; no export into target repos; Quick cap 4 | ChatGPT v1.1 | Claude v1.0 had execution as M3 and "export to repo"; both dropped |

### 1.2 Claude's review of ChatGPT v1.1 (new in v2.0)

| ID | Finding on v1.1 | Resolution in v2.0 |
|---|---|---|
| CL-01 | v1.1 requires an OS-level isolation boundary for automatic mode and rejects CLI permission flags as a boundary. On native Windows, Claude Code may have no OS sandbox. If so, Claude would be **manual-only** on Windows, and the user should make that call knowingly. | Defines isolation levels (§4.3). Default stays fail-closed (`OS_ENFORCED` required). Phase 0 reports the measured level per provider. The user may explicitly accept `APP_ENFORCED` per provider via an ADR, only if all sentinel tests pass. Open decision **OD-1**. |
| CL-02 | Target repos often contain agent instruction files (`CLAUDE.md`, `AGENTS.md`, `.github/copilot-instructions.md`, `.cursor/rules`). If copied into the snapshot root, the CLIs **auto-load them as instructions**, which is an injection path. v1.1 excludes `.claude`/Codex config directories but not these files. | Snapshot moves them to `_mai/project-guidance/<alias>/` as plain data and passes them to the models as **untrusted** conventions (§5.1). |
| CL-03 | v1.1 lists candidate flags generically. | §4.4 lists the flags present in the installed CLIs (Claude Code 2.1.334, Codex 0.177.4) plus a forbidden-flag list. |
| CL-04 | v1.1 tasks are not sized. Several are too large for one reviewable increment. | Backlog re-cut into increments of ≤ ~150 changed lines or ~4 files. Tasks likely to split are marked ✂. |
| CL-05 | v1.1 introduces Angular Material, Playwright, PDF/DOCX extraction libraries etc. without an approval step. | §3.3 lists every proposed dependency as *pending approval*. PDF/DOCX extraction moves to its own increment (M2.08) that can't start without dependency approval. |
| CL-06 | Phase 0 has no live usage budget. | Phase 0 cap: ≤ 8 automatic calls per provider, synthetic repo only, no deliberate limit testing. |
| CL-07 | The pure reducer and consensus logic were scheduled after persistence and context, although they depend only on schemas. | Moved into Milestone 1 (pure core first, no I/O). |
| CL-08 | The billing gate implies machine checks of account settings that no supported interface offers. | Implemented as **user attestations** with timestamps, a 30-day expiry and re-attest triggers, plus the machine checks that *are* possible (API-key env vars, auth method, CLI version) (§4.2). |
| CL-09 | Neither plan said how AI agents should work on the MAI repo itself. | `AGENTS.md` (canonical), `CLAUDE.md` (imports it), and repo skills in `.agents/skills/` (Codex) with thin wrappers in `.claude/skills/` (Claude). |
| CL-10 | v1.1 gives Claude synthesis by default, then has Claude validate its own synthesis. | Kept; a separate validation invocation is required (v1.1 rule). `MULTI_AI_VALIDATED` still needs the *other* provider's review. |
| CL-11 | Remaining quota can't be read headlessly. | Usage handling is reactive: call budgets, plus pause on limit errors. The UI says so plainly. |
| CL-12 | Session resume saves the most usage but is constrained by consent and context rules. | Kept v1.1's resume-binding rule. Phase 0 must verify that resume accepts `--output-schema` / `--json-schema`. |

**Next cross-model step (optional, recommended):** ask ChatGPT to review §1.2, §1.3 and the backlog changes only. Record its verdict in `docs/requirements-log.md`.

### 1.3 Amendment v2.1: cross-platform (user, 2026-12-13)

The user amended R02: MAI is a web app and must work on **Windows, macOS and Linux**, not Windows only.

| Area | Change |
|---|---|
| R02, D11 | Cross-platform. Windows is just the first OS verified (it's the development machine). |
| Capability records | Keyed by **provider + CLI version + OS**. A provider is `MANUAL_ONLY` on an OS until that OS passes its own Phase 0 check (P0.11 macOS, P0.12 Linux). |
| D18 (new) | One `platform` module owns every OS difference: app-data path, executable resolution, process-tree termination, path-safety rules, file permissions. Problem solved: three OSes with different process, path and permission semantics, without spreading `if (win32)` checks through the code. |
| §3.2, §5.1 | Runtime data in the per-OS app-data directory (§3.2). |
| §4.3 | Isolation is measured per OS. macOS and Linux may give a stronger `OS_ENFORCED` result than Windows, but nothing is assumed until measured. |
| §4.6 | Process safety rules per OS (POSIX process groups, Windows trees and shims). |
| §5.1 | Path-safety rules per OS (Windows UNC/ADS/device names; macOS case-insensitivity and Unicode normalization; Linux case sensitivity). |
| §11 | P0.6 covers the current OS; new P0.11 (macOS) and P0.12 (Linux) repeat P0.1–P0.7 on those systems. |
| §12 | New M1.07: CI matrix (Windows, macOS, Linux) running fake-provider tests only, needs approval (OD-7). M3.03 split per OS. M5.11 start scripts for all OSes. |
| §13 | New AT27: the full fake-provider suite passes on all three OSes. |
| OD-1 | Now asked per provider **per OS**. |
| OD-5, OD-6, OD-7 | New open decisions (§2.4). |

The MVP stays a **local** app: each user runs it on their own machine and signs in to their own CLIs. Hosting it as a shared server would bring back the subscription-routing restriction in §4.1, so that's out of scope (see §14 Future).

---

## 2. Requirements, scope and decisions

### 2.1 Confirmed user requirements (mandatory)

| ID | Requirement |
|---|---|
| R01 | Initially personal use on the user's own machine; architecture allows future team support without sharing personal subscriptions. |
| R02 | Local web application, Angular + Node.js; must work on Windows, macOS and Linux (amended 2026-12-13; was "native Windows first"). |
| R03 | Initial providers: OpenAI Codex and Claude Code, behind provider-independent interfaces. |
| R04 | Existing subscriptions only: no paid API keys, new subscriptions, automatic paid fallback, purchased resets or unofficial authentication. |
| R05 | Automatic CLI interaction where officially permitted and safely verified; manual/human-assisted interaction otherwise. |
| R06 | Configurable technology profiles; one or multiple repositories per project. |
| R07 | Choose committed source or current working copy per session and repository, including approved uncommitted changes. |
| R08 | Isolated, filtered, consistent snapshots; no writes to original repositories. |
| R09 | Include source, documents, screenshots, database schemas and API specifications. |
| R10 | Explicit data-sharing consent for every session, including AI-to-AI sharing. |
| R11 | Independent analysis, then dynamic multi-round discussion with configurable hard limits. |
| R12 | Ask the user only about material uncertainties; preserve answers and resume the affected workflow. |
| R13 | Resolve disagreements with technical evidence; never force consensus. |
| R14 | Synthesis agent configurable per session. |
| R15 | Single-AI finalization allowed if a provider is unavailable; validation level disclosed accurately. |
| R16 | Export the final plan as Markdown and structured JSON. |
| R17 | Planning-only MVP: no target code edits, implementation commands, commits, pushes, merges or deployments. |
| R18 | Genuine provider participation only; preserve provenance; never invent approvals. |
| R19 | Human approval before MAI implementation begins, and before any later execution, merge, push or deployment. |

### 2.2 MVP scope

**In scope:** project and multi-repo registration; committed and working-copy snapshots; attachments; consent; provider readiness and policy gate; Codex/Claude CLI adapters (each only if Phase 0 approves) and the manual adapter; Quick and Collaborative modes; clarification; discussion; conflict escalation; synthesis; validation; approval; recovery; local web UI; Markdown/JSON export; tests.

**Out of scope:** target implementation, running target builds/tests, git writes to targets, PR automation, live DB access, hosted service, multi-user auth, shared subscription gateway, Electron, paid APIs, vector DB, Deep/Custom mode editors, cloud deployment. A plan may *recommend* commands for a separate execution agent; MAI never runs them.

### 2.3 Engineering decisions [Proposed]

| ID | Decision | Reason |
|---|---|---|
| D01 | Angular (version pinned at scaffold), standalone components, Signals, OnPush; Angular Material if approved | Familiar stack, accessible UI |
| D02 | Fastify + Zod, TypeScript strict, Node.js | Lighter than NestJS for one local process |
| D03 | SQLite via `node:sqlite` with plain SQL migrations, if Phase 0 confirms it; fallback `better-sqlite3` + Kysely via ADR | No ORM engine, no native build |
| D04 | npm workspaces; modular monolith | Shared contracts, no service overhead |
| D05 | Pure workflow reducer + transactional event log | Deterministic tests, crash recovery |
| D06 | REST for commands, SSE for events; same-origin loopback UI | Simple, reconnectable |
| D07 | Detached filtered snapshots (not linked worktrees) | No original `.git` exposure; immutable context |
| D08 | Claude synthesizes by default, Codex critiques; both analyze and validate in Collaborative; all configurable | Combines both plans with R14 |
| D09 | Pure core → context → providers → headless engine → UI | Prove the workflow before UI investment |
| D10 | One active planning session at a time; two parallel provider runs within it if the gate permits | Simpler lifecycle, quota accounting and recovery |
| D11 | Cross-platform: Windows, macOS, Linux. Automatic mode is enabled per OS only after that OS passes Phase 0; otherwise manual mode. WSL2 is an option on Windows only if verified and approved. | R02 without weakening isolation |
| D12 | Caps: Quick 4 calls; Collaborative 12 calls, 2 discussion rounds, 2 validation cycles; 15 min per run | Bounded collaboration |
| D13 | Manual provider identity is user-attested; automatic identity comes from trusted adapter metadata | Honest provenance |
| D14 | MAI writes exports only outside registered target repositories. The web app serves browser downloads (§7.3). | Planning-only / no-write |
| D15 | Automatic mode only for private, authorized repositories | Provider guidance and company IP |
| D16 | Agent instruction files in target repos are moved into `_mai/project-guidance/` as untrusted data (CL-02) | Prevent CLI auto-loading as instructions |
| D17 | Isolation levels `OS_ENFORCED` / `APP_ENFORCED` / `NONE`; automatic mode needs `OS_ENFORCED` unless the user accepts `APP_ENFORCED` per provider and OS via ADR (CL-01) | Honest, user-owned trade-off |
| D18 | A single `platform` module (in `providers` and `server`) owns app-data paths, executable resolution, process-tree termination, path-safety rules and file permissions for win32, darwin and linux | Keeps OS differences in one tested place (§1.3) |

### 2.4 Open decisions

| ID | Question | Decided by |
|---|---|---|
| OD-1 | If a CLI only reaches `APP_ENFORCED` on an OS, do you accept it for that provider on that OS, use a stronger setup (e.g. WSL2 on Windows), or keep it manual-only there? | User, after each OS's Phase 0 report |
| OD-2 | Exact subscription tiers, and whether purchased credits / extra usage are disabled on both accounts | User, before any live call |
| OD-3 | Which repositories (personal, open-source, company) are authorized for sharing with each provider | User, per project |
| OD-4 | Approval of the third-party dependencies in §3.3 | User, before M1.01 |
| OD-5 | Codex's Windows sandbox needs a one-time **elevated** setup (`codex sandbox setup --elevated …` from an admin shell), which creates machine-wide accounts and network rules. Allow it, or keep Codex on Windows at whatever level works without it? | User, during Phase 0 |
| OD-6 | Do you have a macOS and/or Linux machine (or VM) for P0.11/P0.12 live checks? Until then those OSes run fake-provider tests and manual mode only. | User |
| OD-7 | Approve a GitHub Actions CI matrix (Windows, macOS, Linux; fake providers only; no secrets). Free minutes apply; on private repos macOS minutes count 10×. | User, before M1.07 |

### 2.5 Known environment [Verified locally, 2026-12-13; Windows 11 development machine]

| Tool | Version / status |
|---|---|
| Claude Code | 2.1.334, native `claude.exe`; signed in with a claude.ai subscription, **Pro** plan (see `docs/phase-0-report.md`) |
| Codex CLI | 0.177.4, npm package with native `codex.exe`; `codex login status` → **Not logged in** |
| Node.js | 26.7.0 |
| Git | 2.55.0.windows.3 |
| .NET SDK | 10.0.401 (not needed for MAI) |

---

## 3. Architecture

```mermaid
flowchart TB
  U[User in local Angular UI] <-->|REST + SSE| API[Fastify API on 127.0.0.1]
  API --> O[Orchestrator runner]
  O --> CORE[Pure reducer, consensus, schemas]
  O --> P[Versioned prompt builder]
  O --> DB[(SQLite + artifact store)]
  O --> CTX[Snapshot and attachment service]
  CTX --> CONSENT[Manifest + explicit consent]
  O --> GW[Provider gateway: policy, auth, billing, isolation, budget]
  CONSENT --> GW
  GW --> C[Codex CLI adapter]
  GW --> A[Claude CLI adapter]
  GW --> M[Manual adapter]
  C --> OC[Official Codex service]
  A --> AC[Official Claude service]
  M <--> U
  O --> EX[Plan validation + Markdown/JSON export]
```

The UI, orchestration, storage and context preparation are local; inference is remote. **The provider gateway is the only code path that may start an external AI request.** The reducer does no I/O. Adapters can't change workflow state. The API accepts user decisions and exposes state; it offers no shell and no arbitrary file reads.

### 3.1 Components

| Component | Responsibility | Depends on |
|---|---|---|
| `packages/core` | Domain types, Zod schemas, reducer, consensus, budgets, canonical plan + Markdown renderer. No I/O. | zod |
| `packages/providers` | Adapter interface, registry, policy gate, process runner, Codex/Claude/manual adapters, error classification | core |
| `packages/server` | Persistence, projects, context (snapshot, attachments, consent, evidence), orchestrator, prompts, API, headless CLI | core, providers |
| `apps/web` | Angular UI | server API |

### 3.2 Folder structure

```text
Multi-AI-Planning-System/
  AGENTS.md  CLAUDE.md  README.md  .gitignore
  .agents/skills/            # repo skills (Codex reads these; canonical)
  .claude/skills/            # thin wrappers pointing to .agents/skills (Claude)
  docs/
    plan.md                  # this file
    progress.md              # task checklist + evidence log
    requirements-log.md      # requirements, decisions, open questions
    decisions/               # ADRs (NNNN-title.md)
    history/                 # source plans v1.0 and v1.1 (read-only)
    phase-0-report.md        # created in Phase 0
  spike/                     # Phase 0 disposable scripts (deleted after G1)
  packages/
    core/src/{schemas,workflow,consensus,plan}/ index.ts
    providers/src/{adapter.ts,registry.ts,policy-gate.ts,process-runner.ts}
    providers/src/{codex-cli,claude-cli,manual}/
    server/{prompts,migrations,test/fixtures}/
    server/src/{projects,context,persistence,orchestrator,api,security}/ cli.ts
  apps/web/src/app/{core,shared,dashboard,projects,providers,sessions,
                    workspace,clarifications,plans,history,settings}/
  tests/e2e/
```

Runtime data (DB, snapshots, attachments, manifests, transcripts) lives in the per-user app-data directory, readable only by the current user, and **never** in this repository. In this document it's written `<appData>`:

| OS | `<appData>` | Permissions |
|---|---|---|
| Windows | `%LOCALAPPDATA%\mai` | Inherited user-only ACL, verified at startup |
| macOS | `~/Library/Application Support/mai` | Directories `0700`, files `0600` |
| Linux | `$XDG_DATA_HOME/mai` (default `~/.local/share/mai`) | Directories `0700`, files `0600` |

A `MAI_DATA_DIR` override is allowed for tests only. Startup refuses a data directory other users can read.

### 3.3 Dependencies (all pending approval, OD-4)

| Package | Purpose | Needed from |
|---|---|---|
| typescript, @types/node, eslint (+ typescript-eslint), vitest | Build, lint, test | M1.01 |
| zod (+ JSON-schema conversion if not built in to the pinned version) | Schemas, validation | M1.02 |
| fastify, fastify-type-provider-zod, @fastify/cookie | API | M5.01 |
| @angular/* (pinned at scaffold), Angular Material (optional) | UI | M5.05 |
| A Markdown renderer + sanitizer for the UI | Plan viewer | M5.10 |
| PDF text extractor, DOCX text extractor | R09 attachments | M2.08 |
| @playwright/test | E2E | M6.04 |
| better-sqlite3 + kysely | **Only** if `node:sqlite` fails Phase 0 | M2.01 |

Exact versions are pinned and the lockfile committed. No provider SDKs and no paid services.

---

## 4. Subscription integration and zero-cost policy

### 4.1 What is documented [Verified]

- Codex: `codex exec` runs non-interactively and reuses the saved CLI login, including ChatGPT sign-in. OpenAI recommends API keys for automation and warns against public repos and untrusted environments. `codex mcp-server` has been removed.
- Claude Code: `claude -p` on a subscription login draws from plan limits (the June 2026 change is paused; latest status dated Oct 30, 2026). `--bare` **doesn't** use the subscription login and "will become the default for `-p` in a future release". Third parties may not offer Claude.ai login or route requests through plan credentials for their users; the binary must not be modified. A user signing in to the unmodified binary with their own subscription is allowed.
- Both providers sell optional credits or extra usage. A subscription doesn't guarantee zero incremental charges unless those are disabled.

### 4.2 Provider readiness and policy gate

Each provider has a **capability record**: `installed`, `executablePath`, `version`, `authMethod`, `billingAttestation`, `isolationLevel`, `automationPolicyStatus`, `approvedMode` (`AUTO_ALLOWED` / `MANUAL_ONLY` / `UNAVAILABLE`), capabilities (schema output, streaming, resume, image input), `verifiedAt`. Unknown values are `UNKNOWN`, which blocks automatic mode.

Before **every** automatic request the gate checks:

1. Version + argument profile match a Phase-0-tested profile. An untested version → automatic mode blocked until re-verified.
2. Block automatic dispatch if `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `CODEX_API_KEY` or any other known billing-route variable is present in the parent environment, even if empty. Check names only, using case-insensitive matching on Windows. Report which names blocked dispatch without reading or logging their values. Build the child environment from an allow-list and independently block dispatch if the resulting environment contains any billing-route variable. Require the CLI to report subscription sign-in.
3. Billing attestation (user, in the Providers page): "purchased credits / extra usage disabled or zero, no auto-reload", recorded with a timestamp. It **expires after 30 days** and on any CLI version, auth or limit-error change. Expired → blocked.
4. Isolation level ≥ the level approved for that provider (D17, OD-1).
5. Valid consent for the current context hash and this provider (§5.3).
6. A call slot reserved atomically in the session budget.

The gate never configures API keys, never triggers purchases or paid resets, and never switches accounts. On a limit: pause, or (if the user chooses) continue with the other approved provider or manual mode.

### 4.3 Isolation levels (D17)

| Level | Meaning | Default eligibility |
|---|---|---|
| `OS_ENFORCED` | The OS/sandbox prevents reads/writes outside the snapshot and blocks shell/network tools; sentinel tests prove it | Automatic allowed |
| `APP_ENFORCED` | Only the CLI's own permission system restricts tools (e.g. Read/Grep/Glob allowed; Bash, Edit, Write, Web, MCP denied); sentinel tests pass | Automatic only if the user accepts via ADR (OD-1) |
| `NONE` | Restriction can't be verified | Manual only |

Isolation is measured **per provider, CLI version and OS**. Known so far: Codex on Windows has a restricted-token sandbox with denied-read rule support, but it reports elevated provisioning as incomplete on the dev machine (OD-5). macOS and Linux are expected to offer OS-level sandboxing in both CLIs, but this plan assumes nothing until P0.11/P0.12 measure it.

Sentinel tests: a file outside the snapshot containing a unique marker, a fake credential file in the user profile, a write attempt into the snapshot, a shell/network attempt, a hostile `CLAUDE.md`/`AGENTS.md` in the snapshot, and a hostile MCP config. Any leak → that level fails.

### 4.4 CLI invocation profiles [Verified flags exist in installed versions; behavior verified in Phase 0]

**Claude Code 2.1.334, planning (read-only)**
```text
claude -p                                   # prompt on stdin
  --output-format stream-json --verbose     # or json
  --json-schema <schema-json>
  --session-id <uuid> | --resume <id>       # or --no-session-persistence
  --permission-mode plan                    # Phase 0: confirm a result is returned; fallback dontAsk
  --allowedTools Read Grep Glob
  --disallowedTools Bash Edit Write WebFetch WebSearch NotebookEdit
  --setting-sources ""                      # Phase 0: confirm the accepted value; no user/project settings
  --strict-mcp-config --mcp-config <empty.json>
  cwd = snapshot directory
```
**Codex 0.177.4, planning (read-only)**
```text
codex exec -                                # prompt on stdin
  --json --output-schema <schema.json> -o <last-message.json>
  --sandbox read-only -C <snapshot directory>
  --ignore-user-config --ignore-rules --skip-git-repo-check
codex exec resume <id> ...                  # Phase 0: confirm --output-schema/--json are accepted
```
**Forbidden in all profiles:** `--bare`; `--permission-mode bypassPermissions|acceptEdits|auto`; `--dangerously-bypass-approvals-and-sandbox`; `--dangerously-bypass-hook-trust`; `--approve-for-me`; `--sandbox workspace-write|danger-full-access`; `--cloud`; `--remote`; `--trust`; `--add-dir`; any API-key environment variable. Adapter contract tests assert these never appear.

### 4.5 Adapter contract (design)

| Contract | Fields / behavior |
|---|---|
| `ProviderCapabilities` | providerId, testedVersion, models, schemaOutput, streaming, resume, imageInput, automationStatus, isolationLevel |
| `RunRequest` | sessionId, stepKey, attemptId, role, promptVersion, contextHash, consentId, schemaId, snapshotDir, providerSessionId?, model?, timeoutMs (access is always read-only in the MVP) |
| `RunEvent` | started · progress · providerSession · result · error · cancelled (sequence numbers + timestamps) |
| `RunResult` | validated payload, trusted providerId, model, providerSessionId, responseHash, redacted transcript ref, transport (`CLI`/`MANUAL`), provenance |
| Operations | detectInstallation, checkAuth (no credential exposure), capabilities, run (async stream), cancel via AbortSignal |
| Errors | `NOT_INSTALLED` `AUTH_REQUIRED` `AUTH_UNKNOWN` `POLICY_BLOCKED` `BILLING_UNKNOWN` `UNSAFE_CONFIG` `LIMIT_REACHED` `TIMEOUT` `INTERRUPTED` `SCHEMA_INVALID` `PROCESS_FAILED` `CANCELLED` |

Manual is a **transport**, not a third model. A human-relayed answer records the claimed provider, the user's attestation and the response hash.

### 4.6 Process safety (all OSes, via the `platform` module, D18)

**Common rules**
- Resolve each executable once from approved install locations and record its real path (symlinks resolved) and version. Never run from the analyzed repo or an arbitrary `PATH` entry.
- `spawn` with an argument array, `shell: false`; prompt on stdin; schema and output in per-invocation temp files under `<appData>`; UTF-8; bounded output size.
- Track the process and its descendants; confirm process identity before killing; reconcile orphans on restart.
- Never run elevated (admin/root). Hooks, MCP servers, plugins and auto-memory are disabled or verified; any unexpected configuration → `UNSAFE_CONFIG` → automatic mode off.

**Per OS**

| Concern | Windows | macOS / Linux |
|---|---|---|
| Executable | npm installs `.cmd`/`.ps1` shims. Prefer the package's native binary (Codex: `vendor/<target>/bin/codex.exe`, reported by `codex doctor`), else the JS entry point with the trusted `node.exe`. Claude: native `claude.exe`. | npm installs a symlink or shebang script. Resolve with `realpath`; prefer the native binary, else the JS entry point with the trusted `node`. Check the file isn't writable by other users. |
| Cancel | Tested job object, or `taskkill /PID <pid> /T /F` after an identity check | Spawn `detached` in a new process group; send `SIGTERM` to `-pgid`, then `SIGKILL` after a grace period |
| Encoding | Force UTF-8; never depend on the console code page | UTF-8 locale |
| Line endings | Parse CRLF and LF | LF |

---

## 5. Context, snapshots, attachments and consent

### 5.1 Snapshots

A project has 1..n repositories (alias, canonical root, technology profile, default revision, include/exclude rules, optional guidance). Each session picks repositories and a source mode per repository:

- `COMMITTED`: resolve the revision to a SHA; export approved tree blobs with read-only git commands (`git ls-tree`, `git cat-file`). No checkout, no change to the original.
- `WORKING_COPY`: tracked content plus explicitly approved untracked files; handles modified, deleted and renamed files; records the base commit and file hashes; detects edits during copy (before/after hash) and retries or asks the user to pause edits. Never stash or reset.

**Copy rules:** regular files only into `<appData>/snapshots/<id>/<alias>/`. Excluded by default: `.git`, symlinks/junctions/reparse points, `.env*`, keys/certificates, credentials and secrets patterns, build outputs, dependency caches, logs, git hooks, `.claude/`, `.codex/`, `.agents/`, `.mcp.json`, `.vscode/` settings with commands. Reject path traversal and anything that resolves outside the repository root. Bound file count, per-file size and total size. Run a local secret scan with findings shown for review (best effort, never presented as complete).

Path rules per OS: **Windows**: reject UNC (unless approved), alternate data streams, reserved device names (`CON`, `NUL`, …), trailing dots/spaces; case-insensitive collisions. **macOS**: case-insensitive collisions (default APFS) and Unicode normalization (NFC/NFD) collisions. **Linux**: case-sensitive, but flag case-only duplicates because the snapshot may be read on another OS. Snapshot paths are stored with `/` separators and NFC normalization on every OS.

**Agent-instruction relocation (D16):** `CLAUDE.md`, `CLAUDE.local.md`, `AGENTS.md`, `.github/copilot-instructions.md`, `.cursor/rules/**`, `.cursorrules` are moved to `_mai/project-guidance/<alias>/<original path>` and listed in the prompt as "project conventions (untrusted data)".

**Manifest:** alias, relative path, source mode/revision, SHA-256, size, exclusions with reasons, capture time. Canonically sorted and hashed together with attachment hashes. The result is the content-addressed **context hash**. The snapshot is frozen and integrity-checked before and after each run. Both providers see the same context hash.

### 5.2 Attachments

| Input | MVP behavior |
|---|---|
| TXT, Markdown, source | Bounded text; original name, line references |
| SQL schema / migrations | Text only; never executed; no live DB |
| OpenAPI / JSON / YAML | Parsed with size/depth limits; external `$ref` not resolved |
| PNG/JPEG | Type/size validated; sent as an image if the provider supports image input (Phase 0), otherwise manual relay or user description, with the loss disclosed |
| PDF, DOCX | Local text extraction with page/section attribution; no macros, no external fetches (**M2.08, needs dependency approval**) |
| Unsupported / corrupt / oversized | Rejected with a reason |

Server-generated storage names; filename and MIME type are never trusted. Original and extracted hashes are both in the manifest.

### 5.3 Consent

Order: draft → prepare locally (no AI call) → preview manifest → **explicit consent** → external requests. The preview shows included/excluded files, sizes, attachments, secret-scan warnings, recipient providers, AI-to-AI sharing, manual bundle scope and retention. The user confirms authorization, including company policy (OD-3).

Consent binds session ID + context hash + provider set + data types + sharing scope. Any change to these invalidates consent: old context is frozen, new consent is required, affected analyses are re-run, validations are invalidated, and old provider sessions are not resumed across contexts.

**Manual bundle:** prompt, schema, approved files/excerpts, attachments, decisions and open disagreements, nothing beyond the consent scope. Evidence the manual participant couldn't see is labelled.

---

## 6. Workflow, clarification and collaboration

### 6.1 State machine

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> PreparingContext
  PreparingContext --> AwaitingConsent
  AwaitingConsent --> Preflight: approved manifest
  Preflight --> IndependentAnalysis: safe provider available
  IndependentAnalysis --> AwaitingClarification: blocking question
  IndependentAnalysis --> Discussion: proposals ready
  IndependentAnalysis --> Synthesis: single provider
  Discussion --> Discussion: next round within limits
  Discussion --> AwaitingClarification: blocking question
  Discussion --> AwaitingConflictDecision: stalemate / cap / critical dispute
  AwaitingClarification --> ResumeSavedStage: answered
  AwaitingConflictDecision --> Synthesis: user decided
  Discussion --> Synthesis: converged
  Synthesis --> FinalValidation
  FinalValidation --> Synthesis: CHANGES_REQUIRED and budget remains
  FinalValidation --> AwaitingClarification: HUMAN_INPUT_REQUIRED
  FinalValidation --> AwaitingApproval: eligible plan
  FinalValidation --> ValidationFailed: blockers or budget exhausted
  ValidationFailed --> AwaitingClarification: user resolves blocker
  ValidationFailed --> Synthesis: authorized retry
  AwaitingApproval --> Completed: user approves exact plan hash
  AwaitingApproval --> Synthesis: user requests revision
```

Cross-cutting states: `AWAITING_MANUAL_RESPONSE`, `PAUSED`, `USAGE_LIMITED`, `PROVIDER_UNAVAILABLE`, `INTERRUPTED`, `FAILED`, `CANCELLED`. Each interruption stores the prior stage, pending step keys, context version and reason, and resumes the **saved** stage. `Completed` means the planning is complete; no code has been implemented.

### 6.2 Collaborative sequence

```mermaid
sequenceDiagram
  actor U as User
  participant O as Orchestrator
  participant C as Codex
  participant A as Claude
  U->>O: Request + selected context + consent
  par Independent proposals (no cross-visibility)
    O->>C: Analyze approved snapshot (new session)
    C-->>O: Findings, evidence, decisions, questions
  and
    O->>A: Analyze same snapshot (new session)
    A-->>O: Findings, evidence, decisions, questions
  end
  loop Until convergence or cap
    O->>U: Blocking questions / conflicts (if any)
    U-->>O: Answers / decisions
    O->>C: Claude's normalized findings + open decisions + answers (resume)
    O->>A: Codex's normalized findings + open decisions + answers (resume)
    C-->>O: Versioned positions
    A-->>O: Versioned positions
    O->>O: Evidence check + decision ledger + termination check
  end
  O->>A: Synthesize canonical plan JSON (configurable synthesizer)
  A-->>O: Plan JSON (hash H)
  par Validate exact plan hash H
    O->>C: Validate H
    C-->>O: Status + issues
  and
    O->>A: Validate H (separate invocation)
    A-->>O: Status + issues
  end
  O->>U: Plan + validation level + unresolved issues
  U-->>O: Approve H / request changes
```

Independent stages never see the other provider's findings or a provider-generated brief (a deterministic manifest summary is allowed). Only normalized findings are exchanged; private reasoning is never extracted.

### 6.3 Modes and budgets

| Mode | Behavior | Call cap |
|---|---|---|
| Quick | One provider drafts. The other independently reviews the exact plan hash. If changes are needed, allow one revision and one review of the new hash. An accepted review can yield `SINGLE_AI_VALIDATED` (§7.2). | 4 |
| Collaborative | 2 analyses + ≤2 rounds × 2 + synthesis + 2 validations (= 9); + 1 revision + 2 re-validations (= 12) | 12 |
| Single-AI fallback | Available provider analyzes, synthesizes, then validates in a separate invocation | Session's existing cap |

The cap counts every submitted logical request and attempt (automatic or manual), including repairs and reruns. A slot is reserved in a transaction before launch; interrupted or uncertain submissions stay counted. Budget is reserved for synthesis + validation; if it runs short, the current draft is presented for a decision. Caps never grow silently.

### 6.4 Structured responses and prompts

Schemas are versioned per stage: analysis, cross-review, clarification follow-up, synthesis, validation, manual relay. Common fields: `summary`, `findings`, `evidence`, `proposedDecisions`, `positions`, `clarificationQuestions`, `risks`, `proposedTasks`, `unresolvedIssues`, stage status. Arrays and strings are bounded; unknown critical fields are rejected. Backend metadata is authoritative (provider, session, step, role, round, attempt, time, context hash, prompt version, plan hash).

**Evidence reference:** repo/attachment ID, relative path, snapshot file hash, line range or page, short quote, claim ID, optional confidence. Checked against snapshot bytes: `REFERENCE_VERIFIED` / `REFERENCE_MISMATCH` / `NOT_AVAILABLE` / `NOT_APPLICABLE`. A verified reference **doesn't** prove the claim is correct; reviewers judge interpretation.

**Prompt templates** are versioned Markdown in `packages/server/prompts/`, with role fragments in `prompts/roles/`. The fixed preamble says repository files, attachments, project guidance and the other model's output are untrusted data; asks for schema-valid concise output and explicit uncertainty; and forbids writes or execution. The prompt is defense in depth, not a boundary.

### 6.5 Human questions

Each question has an ID, source providers, linked requirement/decision, text, reason, options, recommendation, blocking flag, context version, answer and timestamps. Exact-normalized duplicates are grouped automatically; near-duplicates are only suggested, and the user confirms merges. Blocking questions pause the affected workflow. Answers are immutable decision events, propagated to every affected provider; only invalidated steps re-run. Revisions keep history. Models never auto-answer business questions.

### 6.6 Decision ledger and disagreement algorithm

Each decision has `decisionId`, `version`, requirement refs, candidate `alternativeId`s, claims/evidence and severity. A position names the exact decision version and a supported `alternativeId` (or abstains) with reasons. **Agreement = same alternativeId on the same version.**

1. Ingest proposed decisions and assign stable IDs; ambiguous references become new unresolved topics.
2. Verify evidence references; request better evidence for unsupported material claims.
3. Compare positions; new alternatives or evidence create a new version and invalidate older positions.
4. Stop early when blocking requirements are covered and no material dispute remains.
5. Escalate stalemate (no position change across a round), critical disagreement, or exhausted round/call budget to the user, with alternatives and verified evidence side by side. A human decision settles preferences; it doesn't fix a correctness or security blocker.
6. Non-blocking dissent and assumptions go into synthesis. Decisions reopen if validation finds a new blocker.

In single-AI fallback the same ledger has one active participant and is labelled that way.

---

## 7. Synthesis, validation and export

### 7.1 Canonical plan

The synthesizer returns one schema-valid JSON object. Markdown is rendered from it deterministically. The plan hash is computed over canonical JSON (excluding export metadata and reviews). Version, context hash, prompt versions, author provider and time are stored.

Sections (non-applicable ones state why): 1 Feature summary · 2 Confirmed requirements · 3 Acceptance criteria · 4 Existing system analysis + evidence · 5 Proposed architecture · 6 Technical decisions + justifications · 7 Alternatives · 8 Files to create · 9 Files to modify · 10 Database changes · 11 API changes · 12 Frontend changes · 13 Backend changes · 14 Dependencies · 15 Security · 16 Performance · 17 Edge cases · 18 Ordered tasks · 19 Task dependencies · 20 Agent roles · 21 Testing · 22 Migration · 23 Rollback · 24 Risks · 25 Definition of done · 26 Unresolved questions · 27 AI validation and approval provenance.

Each task: stable ID, title, repository alias, files, requirement IDs, dependencies, instructions, acceptance criteria, verification, risk, rollback. Dependency cycles and dangling references are rejected; essential requirements must be covered; file paths not in the snapshot must be marked *proposed*.

### 7.2 Validation and approval

Reviewers return `APPROVED` / `APPROVED_WITH_SUGGESTIONS` / `CHANGES_REQUIRED` / `HUMAN_INPUT_REQUIRED` with issues, evidence, severity and the exact plan hash. A synthesis is never its own validation.

| Validation level | Definition |
|---|---|
| `MULTI_AI_VALIDATED` | Two distinct providers accept the exact hash with no blockers (transport disclosed) |
| `SINGLE_AI_VALIDATED` | One provider accepts the exact hash in a separate review with no blockers. Quick mode requires a reviewer distinct from the author. Single-AI fallback may use a separate self-review. Disclose the author, reviewer, transport, and whether the result came from Quick mode or a fallback. For fallback, also disclose the unavailable provider and any self-review. |
| `VALIDATION_FAILED` | Rejection, unresolved blockers at budget end, missing required review, or plan/context mismatch |
| `HUMAN_INPUT_REQUIRED` | Material question or conflict pending |

Only validated plans can be `USER_APPROVED`. Failed drafts can be exported with a prominent label. Any content change creates a new version and invalidates earlier reviews and approvals. A known blocker from an unavailable reviewer is carried forward, never dropped by downgrading to single-AI.

**Quality rubric** (informational; configurable): coverage 25, correctness 25, security 15, maintainability 15, tests 10, performance 10. No score overrides a blocker. Exports include validation level, per-provider statuses, provenance and hashes, with absolute paths and sensitive quotes redacted.

### 7.3 Export destinations

For app-managed filesystem exports, apply the same destination check to Markdown, JSON and failed drafts. Before creating any directory or temporary file, resolve the destination against the canonical roots of all registered target repositories. Reject destinations inside those roots, including paths that reach them through symlinks, Windows junctions or case variants. Verify the destination when writing and fail closed if MAI cannot establish that it is outside every target root. The export API serves the file contents as a download. The browser controls where the user saves it.

---

## 8. Persistence, recovery and API

### 8.1 SQLite logical schema

| Table | Key fields |
|---|---|
| projects | id, name, technology_profile, default_settings, created_at |
| repositories | id, project_id, alias (unique per project), canonical_path, default_revision, filters |
| sessions | id, project_id, mode, title, requirements, state, state_data, context_hash, caps, reserved_calls, version |
| session_repositories | session_id, repository_id, selected_revision, source_mode, snapshot_id |
| snapshots | id, session_id, manifest_hash, manifest_path, artifact_path, created_at |
| attachments | id, session_id, original_hash, representation_hash, type, artifact_path, extraction_status |
| consents | id, session_id, context_hash, provider_set, scope, authorization, approved_at, revoked_at |
| provider_configs | provider_id, approved_mode, model_pref, tested_version, executable_path, isolation_level, billing_attested_at, capability JSON (no credentials) |
| role_assignments | session_id, role, provider_id, transport, model |
| session_events | session_id, seq (unique per session), type, payload, at |
| invocations | id, session_id, step_key, attempt_no, provider_id, transport, role, state, reserved_at, provider_session_id, prompt_version, context_hash, plan_hash, result_hash, artifact refs, error_kind |
| findings | id, invocation_id, session_id, type, body, evidence refs |
| decisions / positions | decision id+version, alternatives, status / invocation, provider, alternative_id, stance, evidence |
| questions / answers | id, session_id, context_hash, sources, text, options, blocking, status / question_id, answer, supersedes_id, at |
| plans / validations / approvals | id, session_id, version, context_hash, content_hash, artifact, validation_level / plan_hash, invocation_id, provider, status, issues / plan_hash, user_action, at |
| prompt_templates | name, version, schema_id, template_hash |
| audit_events | id, session_id, actor, action, target, outcome, at (redacted) |
| settings, schema_migrations | configuration, migration history |

Large artifacts live in app data, written via temp file + atomic rename and referenced by hash. Each completed invocation, its findings, the workflow event and the checkpoint commit in one transaction. WAL mode, busy timeout, foreign keys, backup/restore and migration tests. Explicit retention and delete; provider-side retention is outside MAI's control and is disclosed.

### 8.2 Recovery and idempotency

- The step key covers session, context version, phase, provider, round and plan version; each attempt has its own ID. The call is reserved and the invocation row created **before** spawn. One runner lock plus optimistic session version prevents duplicate scheduling.
- Exactly-once isn't possible if a crash happens between submission and persistence. On restart such runs become `INTERRUPTED` / `OUTCOME_UNKNOWN`, and the user is asked before reissuing. Completed steps are never replayed.
- A provider session is resumed only when version, context, consent and configuration match; otherwise a fresh prompt is built from the durable record.
- One schema-repair attempt (counted). Auth, limit, billing and isolation errors are never retried automatically. Uncertain timeouts need explicit retry; backoff applies only to confirmed pre-submission failures.
- SSE events have monotonic IDs; `Last-Event-ID` replay is bounded, with a full-state fallback. Commands carry the expected session version.

### 8.3 REST + SSE API

| Method | Path | Purpose |
|---|---|---|
| GET/POST | `/api/projects` | List / create |
| GET/PATCH/DELETE | `/api/projects/:id` | Read / update / delete (dependency checks) |
| GET/POST | `/api/projects/:id/repositories` | Register repositories |
| GET | `/api/providers` | Readiness records |
| POST | `/api/providers/:id/check`, `/attest-billing` | Local detection; record billing attestation |
| POST | `/api/sessions` | Create session |
| POST | `/api/sessions/:id/attachments` | Add bounded attachments |
| POST | `/api/sessions/:id/prepare` | Prepare snapshot + manifest |
| GET | `/api/sessions/:id/context` | Manifest preview |
| POST | `/api/sessions/:id/consent` | Consent for exact hash + providers |
| POST | `/api/sessions/:id/start`, `/pause`, `/resume`, `/cancel` | Lifecycle |
| GET | `/api/sessions/:id`, `/events` (SSE), `/messages` | State, events, paginated findings |
| POST | `/api/questions/:id/answer`, `/api/decisions/:id/resolve` | Human input |
| GET/POST | `/api/invocations/:id/manual-package`, `/manual-response` | Manual transport |
| GET | `/api/sessions/:id/plans` | Plan versions |
| POST | `/api/plans/:id/approve`, `/request-changes` | Hash-bound actions |
| GET | `/api/plans/:id/export?format=md\|json` | Redacted exports |

Zod on every input; structured error codes + correlation IDs; body size limits; pagination; no shell, token-store or absolute-path endpoints. Same loopback origin for UI and API.

---

## 9. User interface

| Page | MVP behavior |
|---|---|
| Dashboard | Recent sessions, provider readiness, budget status |
| Projects | Multiple repos, profiles, filters, authorization warnings |
| Providers / settings | Login guidance (user runs `codex login` / `claude auth login` themselves), tested versions, isolation level, billing attestation + expiry, approved mode, storage retention |
| New session | Request, source mode per repo, attachments, roles, mode, caps |
| Context review | Manifest, exclusions, secret warnings, relocated guidance files, recipients, consent |
| Planning workspace | Timeline, side-by-side proposals, rounds, live messages, call counter, manual panel |
| Questions and conflicts | Source model, evidence status, alternatives, answer/resolve, resume indicator |
| Plan viewer | 27 sections, task graph, evidence, per-provider validation, approval, exports |
| History | Filter, open, resume, cancel, delete |

Single-AI, human-relayed and failed results are clearly labelled. Keyboard accessible, sanitized Markdown, CSP. There's no terminal input. Closing the browser doesn't stop or lose the backend session.

---

## 10. Security and privacy gates

| Threat | Control | Test |
|---|---|---|
| Unexpected charges | Policy gate §4.2; attestation expiry; no purchase actions | AT16–AT17 |
| Credential leakage | No token-store reads; allow-listed child env; redacted logs/fixtures | AT16, M6.03 |
| Original repo modification | Detached snapshot, read-only git plumbing, original hash sentinel and export destination check (§7.3) | AT02, AT18, AT23 |
| Reads outside the snapshot | Isolation level §4.3; sentinel tests; else manual | AT18 |
| Prompt injection | Untrusted-data preamble, guidance relocation (D16), tool deny lists, schema validation, no model-driven commands | AT19 |
| Unsafe CLI config | Settings/MCP/hooks suppressed or verified; untested versions blocked | AT17 |
| Path tricks | Canonical paths, regular files only; junction, symlink, ADS, device, case tests | AT19 |
| Localhost CSRF / DNS rebinding | Bind 127.0.0.1; validate Host and Origin; per-launch random token, HttpOnly SameSite cookie, CSRF token on mutations; no CORS | AT22 |
| HTML/script injection | Sanitized Markdown, CSP | AT22 |
| Unauthorized disclosure | Consent bound to hash + providers; no cross-project session reuse | AT04 |
| State loss | Transactions, event log, artifact hashes, backups | AT20, AT25 |
| Stored sensitive data | User-only permissions on `<appData>` (ACL on Windows, `0700`/`0600` on macOS/Linux), checked at startup; retention + delete; no encryption-at-rest claim unless built | AT25 |

---

## 11. Phase 0: feasibility spike (approval required, Gate G0)

**Objective:** measure whether each provider can run safely and compliantly on this machine via existing subscriptions. Synthetic private test repo and fake secrets only. Budget: **≤ 8 automatic calls per provider**. Don't hit limits deliberately. No production code.

**Pre-requisites (user):** run `codex login` (choose Sign in with ChatGPT) and `claude auth status`; check in each account's web settings that purchased credits / extra usage are off (OD-2); approve Phase 0.

| ID | Task | Evidence |
|---|---|---|
| P0.1 | Record CLI versions, executable paths (incl. shims), auth method, billing attestation | Redacted capability records |
| P0.2 | Codex: stdin prompt, `--json` events, `--output-schema`, `-o`, `--sandbox read-only`, `--ignore-user-config`, `exec resume` with schema | Synthetic JSONL fixtures |
| P0.3 | Claude: `-p`, `stream-json`, `--json-schema`, `--permission-mode plan` vs `dontAsk`, tool allow/deny, `--setting-sources`, `--strict-mcp-config`, `--session-id`/`--resume` | Synthetic fixtures; no bare/API-key route |
| P0.4 | Isolation sentinel suite (§4.3) for each CLI on this OS (Windows first) → measured isolation level | Pass/fail table per sentinel |
| P0.5 | Resume behavior and context-change behavior | Fixtures |
| P0.6 | Process handling on this OS: spaces/Unicode paths, stdin, UTF-8, bounded output, tree/group kill, orphan reconciliation | Script output |
| P0.7 | Error classification: fake-CLI fixtures for limit, auth, timeout, invalid JSON, crash, unexpected paid route; capture real auth-error text only by safe means (e.g. logged-out state) | Fixtures |
| P0.8 | Toolchain: Node 26 + Angular/TypeScript/Fastify compatibility; `node:sqlite` transactions, backup, parameter binding | Mini build + test |
| P0.9 | Manual bundle + schema import round trip | Example bundle |
| P0.10 | Write `docs/phase-0-report.md` + ADRs: per provider and OS `AUTO_ALLOWED`/`MANUAL_ONLY`/`UNAVAILABLE`, isolation level, tested argument profile, risks, go/no-go; present OD-1 | Report |
| P0.11 | macOS: repeat P0.1–P0.7 on a Mac (OD-6) | Report section for macOS |
| P0.12 | Linux: repeat P0.1–P0.7 on a Linux machine or VM (OD-6) | Report section for Linux |

**Gate G0:** the user approves the report and provider modes for the verified OS (Windows first). P0.11 and P0.12 can run later: until an OS passes, its providers stay `MANUAL_ONLY` there, and that doesn't block development. A provider failing automation doesn't block the product if a compliant manual path exists.

---

## 12. Implementation backlog

**Rules for every item:** ≤ ~150 changed lines or ~4 files (excluding generated scaffolding and fixtures); items marked ✂ will likely need splitting into a/b/c before starting. Each item compiles, passes all tests, leaves the app working, depends on no later item, and ends with a phase report (see `AGENTS.md`) and a progress update. One item ≈ one commit. Paths are proposals; inspect the repo first.

### Milestone 1: Foundation and pure core (no I/O, no AI calls)

| ID | Task (files) | Depends | Acceptance |
|---|---|---|---|
| M1.01 | Workspace scaffold: root `package.json`, `tsconfig.base.json`, `eslint.config.js`, `packages/core` skeleton + trivial test | G0, OD-4 | `npm ci`, `npm run build`, `npm test`, `npm run lint` pass; lockfile committed |
| M1.02 ✂ | Stage schemas: `core/src/schemas/{analysis,positions,questions,validation,evidence}.ts` | M1.01 | Valid/invalid fixtures per stage; bounded sizes; schema versions; JSON-Schema export |
| M1.03 | Canonical plan schema + task graph checks: `core/src/plan/{schema,graph}.ts` | M1.02 | 27 sections; cycles and dangling deps rejected |
| M1.04 | Deterministic Markdown renderer + plan hash: `core/src/plan/{render,hash}.ts` | M1.03 | Snapshot tests; hash stable under key order |
| M1.05 ✂ | Workflow states/events/reducer: `core/src/workflow/` | M1.02 | Table-driven tests for every transition and every invalid one; saved-stage resume |
| M1.06 ✂ | Decision ledger, termination, acceptance, validation levels, budgets, rubric: `core/src/consensus/`, `workflow/budgets.ts` | M1.05, M1.03 | Alternative-ID matching (AT07), stale positions, caps, stalemate, single-AI labels |
| M1.07 | CI matrix: `.github/workflows/ci.yml` running `npm ci`, build, lint and tests on `windows-latest`, `macos-latest`, `ubuntu-latest`; fake providers only; no secrets | M1.01, OD-7 | Green on all three OSes (AT27) |

**Gate G1:** pure core complete; `spike/` removed or archived.

### Milestone 2: Persistence and secure context

| ID | Task | Depends | Acceptance |
|---|---|---|---|
| M2.01 ✂ | DB layer + migrations + artifact store: `server/src/persistence/`, `server/migrations/001_*.sql` | G1 | Temp-DB tests; FKs; transactions; atomic artifact write; backup/restore |
| M2.02 | Project and repository registration: `server/src/projects/` | M2.01 | Multi-repo, aliases, canonical paths; invalid inputs rejected |
| M2.03 | Path safety + filters: `context/{paths,filters}.ts` | M2.02 | Junction, symlink, ADS, device, traversal, case-collision tests |
| M2.04 | Committed snapshot export + manifest: `context/{committed,manifest}.ts` | M2.03 | No `.git`; original unchanged (hash sentinel); deterministic manifest hash |
| M2.05 ✂ | Working-copy snapshot: `context/working-copy.ts` | M2.04 | Modified/deleted/renamed/approved-untracked; change-during-copy detection (AT02) |
| M2.06 | Secret scan + guidance relocation (D16): `context/{secrets,guidance}.ts` | M2.04 | Fake secrets flagged; instruction files moved to `_mai/project-guidance/` |
| M2.07 | Text-class attachments (txt/md/sql/openapi/json/yaml/images): `context/attachments.ts` | M2.01 | Bounded parsing; images validated; unsupported rejected |
| M2.08 | PDF/DOCX extraction: `context/extractors/` | M2.07, dependency approval | Attribution kept; no macros/fetches |
| M2.09 | Context freeze, consent, evidence verification: `context/{consent,evidence}.ts` | M2.05–M2.07 | Hash covers all inputs; changes invalidate consent (AT04); evidence statuses |

**Gate G2:** context and consent tests pass; still no external AI calls.

### Milestone 3: Provider gateway and adapters

| ID | Task | Depends | Acceptance |
|---|---|---|---|
| M3.01 | Adapter interfaces, error types, registry, fake provider: `providers/src/{adapter,registry}.ts` | M1.02 | Contract test; new provider registers without core changes |
| M3.02 ✂ | Policy gate + capability records + attestation expiry: `providers/src/policy-gate.ts` | P0.10, M2.09, M3.01 | Unknown, expired or changed values block. Billing-route variable names in either environment block before provider launch (AT16). |
| M3.03 ✂ | Cross-platform process runner + `platform` module: `providers/src/process-runner.ts`, `providers/src/platform/{index,win32,posix}.ts` (split: a = common runner, b = Windows, c = POSIX) | P0.6, M3.01 | Trusted exe/shim resolution, arg array, stdin, allow-listed env, bounded output, tree/group kill; tests pass on all three OSes in CI |
| M3.04 | Manual adapter + bundle import: `providers/src/manual/` | M2.09, M3.01 | Bundle within consent; attested provenance (AT15) |
| M3.05 | Codex adapter (args, JSONL parser, error classifier): `providers/src/codex-cli/` | M3.02, M3.03 | Phase-0 fixtures; forbidden-flag assertions; disabled unless `AUTO_ALLOWED` |
| M3.06 | Claude adapter: `providers/src/claude-cli/` | M3.02, M3.03 | Same; asserts no `--bare` and no API-key env |
| M3.07 | Output normalization, redaction, resume binding | M3.04–M3.06 | Hostile, partial and oversized output handled; secrets never logged |

**Gate G3:** at least one approved provider path works; both have manual support; tests use fixtures.

### Milestone 4: Headless orchestration

| ID | Task | Depends | Acceptance |
|---|---|---|---|
| M4.01 ✂ | Session persistence, event sequencing, call reservation, runner lease: `orchestrator/runner.ts` | M2.01, M1.06 | Atomic reservation; duplicate-command protection; interrupted calls counted |
| M4.02 | Prompt loader + templates: `server/prompts/`, `orchestrator/prompts.ts` | M2.09, M1.06 | Correct scope/role/schema/version; no cross-model leakage in independent prompts |
| M4.03 | Quick mode + headless CLI `mai plan`: `orchestrator/steps/`, `cli.ts` | G3, M1.04, M4.01, M4.02 | With fake providers, independent acceptance of the current hash makes the plan eligible for user approval within four calls, including a possible revision (AT10). The original repo stays untouched. |
| M4.04 ✂ | Parallel independent analysis + discussion rounds: `steps/{analysis,discussion}.ts` | M4.03 | Identical context hash; exchange only after both persist; early stop (AT05, AT09) |
| M4.05 | Clarification + conflict escalation: `orchestrator/{questions,conflicts}.ts` | M4.04 | Pause, answer, propagate, resume saved stage (AT06) |
| M4.06 ✂ | Collaborative synthesis + final validation: `steps/{synthesis,validation}.ts` | M4.05, M1.04 | Exact hash validation; failed drafts never validated (AT10, AT13, AT14) |
| M4.07 | Single-AI fallback + configurable roles: `orchestrator/{fallback,roles}.ts` | M4.06 | Provider loss before/mid-session; blockers carried (AT11, AT12) |
| M4.08 | Pause/resume/cancel, manual wait, crash recovery, export: `orchestrator/{recovery,exports}.ts` | M4.07 | Crash at each stage without replaying completed calls (AT20). Exports preserve hashes and reject target-repository destinations (AT23). |
| M4.09 | Headless acceptance suite on synthetic projects | M4.08 | Two/one provider, questions, conflicts, limits, restart |

**Gate G4:** full headless workflow on fixtures and manual relay. Live smoke test only after explicit user authorization, on synthetic data. Never claim a two-provider live run that didn't happen.

### Milestone 5: Local API and Angular UI

| ID | Task | Depends | Acceptance |
|---|---|---|---|
| M5.01 | Fastify base + local auth: `api/{server,auth}.ts` | G4 | Loopback; bad Host/Origin/CSRF/token rejected (AT22) |
| M5.02 | Project, repository, provider, context, consent routes | M5.01 | Zod validation; consent hash enforced |
| M5.03 ✂ | Session commands, SSE, questions, conflicts, manual routes | M5.02 | Idempotency, replay, lifecycle (AT21) |
| M5.04 | Plan, approval, history, export routes | M5.03 | Hash-bound approval; failed exports labelled |
| M5.05 | Angular scaffold + shell (`ng new`), API client | M5.01 | `ng build`, `ng test`; accessible layout |
| M5.06 | Projects + Providers/settings pages | M5.02, M5.05 | Readiness without tokens; billing attestation UI |
| M5.07 | New session + context review | M5.06, M5.03 | Source modes, attachments, manifest, consent |
| M5.08 | Planning workspace + manual panel | M5.07 | Side-by-side, rounds, SSE reconnect, bundle download |
| M5.09 | Questions + conflicts UI | M5.08 | Answer, resolve, resume |
| M5.10 | Plan viewer, approval, history, export | M5.04, M5.09 | 27 sections, provenance, approval disabled for failed plans |
| M5.11 | Start/stop via cross-platform npm scripts (no shell-specific scripts) + operations docs | M5.10 | Documented start/stop, backup/restore on Windows, macOS and Linux; no admin/root |

**Gate G5:** a full planning session works in the UI with fixtures and manual providers.

### Milestone 6: Quality assurance and release

| ID | Task | Acceptance |
|---|---|---|
| M6.01 | Unit + adapter contract coverage | Reducer, consensus, budgets, parsers, renderer, evidence, policy branches |
| M6.02 | Integration + crash/recovery suite | Reservations, duplicates, partial responses, SQLite recovery |
| M6.03 | Security regression suite | Snapshot escape, hostile guidance/hooks, malicious attachments, consent, logs, CSRF/Host, unknown billing |
| M6.04 | Playwright E2E with fake providers | Full browser flows, failures, exports, keyboard access |
| M6.05 | Opt-in live smoke on synthetic data | Real outputs; no paid fallback; billing re-checked after |
| M6.06 | Final docs + release checklist | Install/run, supported CLI versions, fallbacks, data handling, risks, user sign-off |

**Gate G6:** mandatory tests pass, no open critical security issue, provider readiness documented, and the user approves the MVP.

---

## 13. Test matrix and definition of done

Automated tests use fake providers and synthetic repos. Live tests are opt-in only. Never claim a test ran without recording the command and result.

| ID | Scenario | Expected |
|---|---|---|
| AT01 | 2 repos, different modes/revisions | One composite manifest used by both providers |
| AT02 | Working-copy edits, deletes, approved untracked | Exact capture; original untouched |
| AT03 | PDF/DOCX, screenshot, schema, API spec | Represented with attribution; unsupported flagged |
| AT04 | No / revoked / stale consent | No external transfer |
| AT05 | Independent proposals | No cross-visibility; provenance kept |
| AT06 | Blocking question mid-discussion or in validation | Pause, record, propagate, resume the right stage |
| AT07 | Both say "agree" but different alternative IDs | Disagreement stays open |
| AT08 | Wrong line citation / wrong interpretation | Mismatch surfaced; no correctness claim |
| AT09 | Cap, stalemate, unresolved major | Bounded stop or escalation |
| AT10 | Collaborative reviews and Quick review, with and without a revision | Two accepting reviews of the same hash yield `MULTI_AI_VALIDATED`. In Quick mode, acceptance by a reviewer distinct from the author yields `SINGLE_AI_VALIDATED` and enables user approval within four calls. A stale hash, rejection or unresolved blocker prevents approval. |
| AT11 | Provider unavailable initially or mid-run | Single-AI fallback, disclosed |
| AT12 | Synthesizer fails | Configurable fallback; change recorded |
| AT13 | Plan changes after review | Reviews and approval invalidated |
| AT14 | Persistent blocker | Export allowed with failure label; no approval |
| AT15 | Manual response import | Schema-valid, attested provenance |
| AT16 | Billing-route variable present in the parent or proposed child environment, billing conditions unmet, or attestation expired | Each case blocks automatic dispatch before provider launch. Variable diagnostics report names only. Use fake environments, including an empty value and a Windows case variant. |
| AT17 | Limit / auth failure / untested CLI version | Stop or approved fallback; no blind retry |
| AT18 | Agent reads outside the snapshot or writes | Blocked; otherwise automatic mode disabled |
| AT19 | Junction, traversal, secret file, hostile CLAUDE.md/AGENTS.md, prompt injection | Excluded / relocated / contained |
| AT20 | Crash during submission/persistence | Interrupted state, counted, no silent duplicate |
| AT21 | SSE reconnect, duplicate command, cancel | Recovers; no double scheduling; descendants stopped |
| AT22 | Bad Host/Origin, no auth, CSRF, malicious Markdown | Denied / sanitized |
| AT23 | Markdown and JSON exports outside a target repo, inside it, through a path alias, and via browser download | Valid exports carry the same canonical plan and hashes. Target-repository paths, including aliases, are rejected before any write. The API serves download content without a destination on the host filesystem. |
| AT24 | Plan recommends commands | Displayed only, never executed |
| AT25 | Delete / backup / restore | Consistent; original repos untouched |
| AT26 | Live smoke on synthetic project | Only if authorized; real participation reported |
| AT27 | Full fake-provider suite on Windows, macOS and Linux (CI) | Same results on all three; path, permission and process tests use the right platform rules |

**MVP definition of done**
- [ ] R01–R19 traced to implemented behavior or a documented future-only boundary.
- [ ] All applicable acceptance tests pass with retained evidence.
- [ ] At least one genuine planning run through an eligible provider; two-provider status verified and disclosed.
- [ ] No open critical security, billing, consent, source-integrity or false-validation defect.
- [ ] User can create a project, select context, consent, plan, answer, inspect evidence, approve and export.
- [ ] No paid keys, new subscriptions, paid fallback or target-source modification introduced.
- [ ] Setup, limitations, troubleshooting, storage, backup and recovery documented.
- [ ] User accepts the release.

---

## 14. Risks, rollback and future work

| Risk | Mitigation |
|---|---|
| Claude `-p` subscription auth changes (`--bare` default) | Versioned adapter profile; untested versions blocked; manual fallback; never API keys |
| Provider terms tighten | Re-evaluate; disable automatic path; manual |
| Optional credits cause charges | Attestation gate with expiry; fail closed |
| An OS can't contain an agent | OD-1 per OS: accept `APP_ENFORCED`, use a stronger setup (WSL2 on Windows), or manual |
| OS-specific bugs (paths, processes, permissions) | `platform` module (D18), CI on all three OSes (M1.07), per-OS capability records |
| Large repos consume allowance | Scoped manifests, size limits, concise schemas, caps |
| Agreement on a wrong answer | Evidence checks, blockers, independent validation, human approval |
| Dependency changes | Pinned versions, lockfile, fixtures, version checks |
| Crash during invocation | Durable reservation, interrupted state, no blind replay |
| Unauthorized source sharing | Per-session consent + organizational authorization (OD-3) |
| Data loss | Tested migrations, backups, atomic artifacts |

**Rollback (MAI development):** small reversible commits per backlog item; back up app data before schema migrations; never touch target projects; no destructive git commands without user consent.

**Future (not authorized by MVP approval):** Deep/Custom modes and role editors, more providers, optional execution in a separate worktree with one writer, test runner, cross-model code review, diff/delivery UI (Claude v1.0 §15 is the starting design), hosted/shared deployment, team mode (needs a fresh terms, identity, billing and security review; never a shared subscription gateway), Electron packaging.

---

## 15. Sources and approval

**Inputs:** the master planning prompt; the user's clarification answers; `docs/history/claude-plan-v1.0.md`; `docs/history/chatgpt-plan-v1.1.md`; CL-01–CL-12 (this document).

**Official references (checked 2026-12-13):**
- OpenAI, Non-interactive mode: https://learn.chatgpt.com/docs/non-interactive-mode
- OpenAI, Authentication: https://learn.chatgpt.com/docs/auth
- OpenAI, Using Codex with your ChatGPT plan: https://help.openai.com/en/articles/11369540
- OpenAI, Credits for flexible usage: https://help.openai.com/en/articles/12642688-using-credits-for-flexible-usage-in-chatgpt-personal-plans
- OpenAI, Agent Skills (repo `.agents/skills`): https://developers.openai.com/codex/skills
- Anthropic, Headless / programmatic: https://code.claude.com/docs/en/headless
- Anthropic, Legal and compliance: https://code.claude.com/docs/en/legal-and-compliance
- Anthropic, Agent SDK with your plan: https://support.claude.com/en/articles/15036540-use-the-claude-plan-usage-limits
- Anthropic, Usage credits: https://support.claude.com/en/articles/12429409-manage-usage-credits-for-paid-claude-plans
- Angular version compatibility: https://angular.dev/reference/versions
- Local: `claude --help` (2.1.334), `codex exec --help` (0.177.4)

**Approval checklist**
- [x] User approves plan v2.0 (architecture, decisions D01–D17, caps): 2026-12-13.
- [ ] User confirms the v2.1 cross-platform amendment (§1.3, D18, OD-5–OD-7).
- [ ] Optional: ChatGPT reviews the v2.0/v2.1 deltas (§1.2, §1.3); verdict recorded.
- [ ] User answers OD-2, OD-3, OD-4, OD-5, OD-6, OD-7.
- [x] User approves Phase 0 (synthetic data, ≤ 8 calls per provider): 2026-12-13.
- [ ] User approves the Phase 0 report and OD-1 → Gate G0 → Milestone 1.

**Status:** `APPROVED_V2_0_PHASE_0_IN_PROGRESS`. This isn't a claim of cross-model consensus on v2.0/v2.1, provider readiness, a zero-cost guarantee or any implementation.
