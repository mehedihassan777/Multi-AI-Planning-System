# Multi-AI Dev Team (MAI) — Final Execution Plan

| Document | Value |
|---|---|
| Version | 1.1 — consolidated implementation baseline |
| Date | 2026-12-13 |
| Status | Ready for human architecture review; production implementation not yet approved |
| Independent review status | ChatGPT reviewed Claude v1.0; Claude has not yet reviewed this consolidated revision |
| Target | Windows, local Angular + Node.js web application |
| MVP | Planning only, with genuine multi-AI discussion and single-AI fallback |
| Incremental AI/infrastructure cost target | $0; existing subscriptions only, subject to provider controls and availability |
| Working name | `mai` |

> **Instructions for the implementing agent:** Read this entire file before starting. Treat confirmed user requirements as mandatory. Treat proposed defaults as adjustable engineering decisions. Do not begin Phase 0 or write production code until the user explicitly authorizes the relevant phase. Never use paid API keys, buy credits, bypass provider rules, fabricate another model's participation, or modify the selected project repositories. If a blocking uncertainty arises, ask the user and stop the affected work. Update the task checklist, decision log and verification evidence after every completed phase.

## 0. Executive summary and authority

Build a local planning application that takes a feature request, bug report or refactoring request, prepares an approved and immutable context from one or more repositories, asks OpenAI Codex and Claude Code for independent proposals, exchanges their findings, resolves disagreements using evidence and human input, and produces a versioned implementation plan in Markdown and JSON.

The user can then hand the plan to a coding agent separately. MAI will not implement the target feature in the MVP. This document is the execution plan **for building MAI**, not an instruction to execute changes in any repository today.

This revision combines ChatGPT's prior system design, the user's two clarification rounds, Claude's supplied `requirements-log.md` and v1.0 system design, and ChatGPT's CR-01–CR-12 cross-review. Where the documents conflict, the user's explicit clarification answers take priority. A finding addressed in this document is not automatically verified by testing or independently accepted by Claude.

### 0.1 Confirmed user requirements

| ID | Requirement |
|---|---|
| R01 | Initially personal use on the user's own machine; architecture should allow future team support without sharing personal subscriptions. |
| R02 | Local web application using Angular and Node.js; native Windows first. |
| R03 | Initial AI providers: OpenAI Codex and Claude Code, with provider-independent interfaces. |
| R04 | Use existing subscriptions only; no paid API keys, new subscriptions, automatic paid fallback, purchased resets or unofficial authentication. |
| R05 | Automatic CLI interaction where officially permitted and safely verified; manual/human-assisted interaction otherwise. |
| R06 | Configurable technology profiles; support one or multiple repositories per project. |
| R07 | Select committed source or current working-copy source per session/repository, including approved uncommitted changes. |
| R08 | Create isolated, filtered, consistent snapshots; no writes to original repositories. |
| R09 | Include source, documents, screenshots, database schemas and API specifications. |
| R10 | Require explicit data-sharing consent for every session, including approved AI-to-AI sharing. |
| R11 | Independent analysis, then dynamic multi-round discussion with configurable hard limits. |
| R12 | Ask the user only about material uncertainties; preserve answers and resume the affected workflow. |
| R13 | Resolve disagreements with technical evidence; do not force consensus. |
| R14 | Synthesis agent configurable per session. |
| R15 | Allow single-AI finalization if another provider is unavailable; accurately disclose the validation level. |
| R16 | Export the final implementation plan as both Markdown and structured JSON. |
| R17 | Planning-only MVP; target source code edits, implementation commands, commits, pushes, merges and deployments are out of scope. |
| R18 | Genuine provider participation only; preserve provenance and never invent approvals. |
| R19 | Human approval before MAI implementation begins, and before any later execution, merge, push or deployment. |

### 0.2 MVP scope and exclusions

**In scope:** project registration, multi-repository snapshots, attachments, consent, provider readiness, manual and eligible CLI adapters, Quick and Collaborative modes, clarification, discussion, synthesis, validation, user approval, session recovery, local UI, exports and tests.

**Out of scope:** automatic target-feature implementation, arbitrary project commands, running target-project builds/tests, git writes, automated pull requests, live database access, hosted service, multi-user authentication, shared subscription gateway, Electron, paid APIs, vector database, Deep/Custom mode editors and automatic cloud deployment. The plan may recommend target tests and commands for a separate execution agent, but MAI must not run them.

### 0.3 Proposed engineering decisions (pending approval of this revision)

| Decision | Proposed baseline | Reason |
|---|---|---|
| D01 | Angular standalone components, Signals, OnPush; Angular Material where useful | Familiar stack and accessible UI. |
| D02 | Fastify + Zod, TypeScript, Node.js | Lighter than NestJS for a single local process. |
| D03 | SQLite via `node:sqlite`, plain SQL migrations | Avoid an ORM/native build if verified; fallback to a supported SQLite library and Kysely if needed. |
| D04 | npm workspaces; modular monolith | Shared contracts, no distributed-service overhead. |
| D05 | Pure workflow reducer + transactional event log | Deterministic testing and crash recovery. |
| D06 | REST + SSE, same-origin localhost UI | Simple command/event split and reconnect behavior. |
| D07 | Detached filtered snapshots, not linked Git worktrees | Prevent exposure of original Git metadata and maintain an immutable context. Actual filesystem isolation is a separate requirement. |
| D08 | Claude synthesis by default when available; Codex critic; both configurable | Combines Claude's recommendation with the user's configurability requirement. Both independently analyze and validate in Collaborative mode. |
| D09 | Quick + Collaborative first; headless core before web UI | Validate the core workflow before investing in UI. |
| D10 | One active planning session at a time initially; two independent runs may occur within it if the provider safety gate permits | Simplify process lifecycle, quota accounting and recovery. |
| D11 | Native Windows; WSL2 only if separately verified and authorized; otherwise assisted mode | Preserve Windows-first scope without weakening isolation. |
| D12 | Default Quick cap 4; Collaborative cap 12, 2 discussion rounds, 2 validation cycles | Bounded collaboration. Quick cap increased from Claude's proposed 3 to allow a revised plan to be reviewed again. |
| D13 | Manual provider identity is user-attested; automatic identity is derived from trusted adapter metadata | Honest provenance. |
| D14 | Export to a user-selected destination or browser download; no export into target repositories by default | Preserve planning-only/no-write scope. |
| D15 | Private, authorized repositories only for automated mode initially | Conservative response to provider guidance and company IP risk; broader use requires review. |

### 0.4 Known environment and unresolved gates

The following values come from Claude's supplied local report, not a test executed by ChatGPT:

| Tool | Reported version / status |
|---|---|
| Codex CLI | 0.177.4; `codex login status` reported **Not logged in** |
| Claude Code | 2.1.334; subscription sign-in method unverified |
| Node.js | 26.7.0 |
| Git | 2.55.0.windows.3 |
| .NET SDK | 10.0.401; not needed to build MAI |

The later reported Codex status takes precedence over the earlier user belief that both CLIs were authenticated. Recheck locally. The exact subscription tiers, available billing controls, CLI behavior on Windows, and effective isolation must be verified in Phase 0. Company repository authorization must be confirmed before use; do not assume all repositories are .NET/Angular or small. No real source code may be sent before consent.

## 1. Architecture

```mermaid
flowchart TB
  U[User in local Angular UI] <-->|REST + SSE| API[Fastify API on 127.0.0.1]
  API --> O[Orchestrator runner]
  O --> CORE[Pure reducer + consensus + schemas]
  O --> P[Versioned prompt builder]
  O --> DB[(SQLite + artifact store)]
  O --> CTX[Snapshot and attachment service]
  CTX --> CONSENT[Manifest + explicit consent]
  O --> GW[Provider gateway: policy, auth, billing, quota]
  CONSENT --> GW
  GW --> C[Codex CLI adapter]
  GW --> A[Claude CLI adapter]
  GW --> M[Manual adapter]
  C --> OC[Official Codex service]
  A --> AC[Official Claude service]
  M <--> U
  O --> EX[Plan validation and Markdown / JSON export]
```

The browser, orchestration, storage and context preparation are local; model inference is remote. The provider gateway is the only code path allowed to initiate an external AI request. The reducer never invokes a provider or accesses the filesystem. Provider adapters cannot change workflow state directly. The API accepts user decisions and exposes durable state; it does not offer a shell or arbitrary filesystem reads.

### 1.1 Stack and version strategy

- Angular, TypeScript strict mode, Signals, Angular Material, Fastify, Zod, npm workspaces, SQLite, Git CLI, Vitest and Playwright for MAI's tests.
- Pin exact compatible dependency versions and commit the lockfile after the spike. Prefer a maintained Node release. Angular's compatibility table lists Node 26 support for Angular 22; confirm the selected Angular/TypeScript/Fastify/Node combination during scaffolding. Do not blindly use `latest` for provider CLIs or dependencies.
- Use a supported `node:sqlite` configuration only if the spike confirms stability, transactions, backup/restore, parameter binding and Windows packaging. Otherwise record the selected alternative in an architecture decision record (ADR).
- No paid SDK, external database, Redis, Docker or Electron is required for the initial design. If stronger isolation is necessary, the verified assisted path remains available without buying infrastructure.

### 1.2 Proposed folder structure

```text
mai/
  package.json                  # npm workspaces and scripts
  package-lock.json
  tsconfig.base.json
  eslint.config.js
  .gitignore
  README.md
  docs/
    plan.md                     # this baseline, copied only into the MAI repo
    requirements-log.md
    decisions/
    phase-0-report.md
    security.md
    operations.md
  spike/                        # opt-in disposable verification only
  packages/
    core/src/
      schemas/                  # analysis, decisions, questions, plan, validation
      workflow/                 # states, events, reducer, budgets
      consensus/                # alternative/version matching and acceptance
      plan/                     # canonical plan and Markdown renderer
      index.ts
    providers/src/
      adapter.ts
      registry.ts
      policy-gate.ts
      process-runner.ts
      codex-cli/                # args, parser, adapter
      claude-cli/               # args, parser, adapter
      manual/                   # request package and response import
    server/
      prompts/                  # versioned templates and roles
      migrations/
      src/
        projects/
        context/                # snapshot, attachment, consent, evidence
        persistence/            # DB, repositories, artifact store
        orchestrator/           # runner, step handlers, recovery, clarification
        api/                    # routes, auth, SSE, validation
        security/
        cli.ts                  # local headless entry point
      test/fixtures/
  apps/web/src/app/
    core/ shared/ dashboard/ projects/ providers/ sessions/
    workspace/ clarifications/ plans/ history/ settings/
  tests/e2e/
```

Use `%LOCALAPPDATA%\mai\` for database, snapshots, attachments, manifests and transcripts, separate from original repositories and the MAI source tree. Restrict access to the current user. Never commit runtime data, credentials or real project content to the MAI repository.

## 2. Subscription integration and zero-cost policy

### 2.1 What is documented and what remains conditional

Codex offers non-interactive `codex exec` and machine-readable output. Claude Code offers non-interactive `claude -p` and structured output. These are potential personal-development integration mechanisms, not a blanket authorization for a third-party subscription proxy. The user must authenticate directly with official tools. Claude's documented bare mode does not use subscription login, and ordinary non-interactive mode can discover unsafe local configuration. Do not use bare mode as a workaround for subscription access. [S1–S5]

An existing paid subscription does not guarantee unlimited use or zero incremental charges. OpenAI documents that purchased credits can be used after included allowance is exhausted; Claude offers optional usage credits. [S2, S6] Removing API keys alone does not guarantee cost safety.

### 2.2 Provider readiness and policy gate

Maintain a capability record per provider/version with `installed`, `version`, `authMethod`, `billingStatus`, `isolationStatus`, `automationPolicyStatus`, `approvedMode`, supported input/output capabilities, and verification timestamp. Use `UNKNOWN` for unavailable information. Do not claim to have queried account settings that cannot be accessed through supported interfaces.

Before each automatic request, enforce all of the following:

1. Provider version and invocation flags match a tested capability profile; terms allow the actual personal use case.
2. Official login is verified as subscription authentication; no alternate paid API/cloud route is active. Use a minimal allowlisted environment, remove billing-related overrides and do not read or copy provider token stores.
3. User confirms provider billing settings through native interfaces when not machine-readable. OpenAI purchased-credit balance must be zero or credit use must be reliably disabled; automatic reload and paid reset usage must be disabled/not available. Claude extra usage/credits must be disabled. Do not assume zero balance prevents every provider billing path.
4. A subscription-only operating condition is established and recorded. If verification is stale, contradictory or inadequate, block automatic mode. Recheck immediately on billing/auth/version changes or quota errors. Do not deliberately exhaust a live quota to test this.
5. Effective filesystem, tool, configuration and process isolation was verified for the installed version. No automatic permission elevation, network tools or arbitrary commands.
6. Current context and destination providers match valid session consent; request budget is reserved atomically before invocation.

Never configure API keys, trigger purchases, use paid resets or auto-switch billing accounts. On a provider limit, pause or explicitly downgrade to an available approved provider. Manual interaction is not a guarantee of free usage; prompt the user to verify their own billing settings there as well. If no safe subscription-only path exists, pause rather than attempt paid execution.

### 2.3 Adapter contract (design, not implemented code)

| Contract | Required fields / behavior |
|---|---|
| ProviderCapabilities | provider ID, tested version, available models, JSON schema, streaming, resume, image input, automation status |
| RunRequest | session ID, step ID, attempt ID, phase/role, prompt version, context hash, consent ID, schema ID, approved working directory, optional provider session ID, model, timeout, read-only access policy |
| RunEvent | started, progress, provider-session reference, structured result, classified error, cancelled; normalized sequence and timestamps |
| RunResult | validated payload, trusted provider ID, model if known, provider session reference, response hash, redacted transcript reference, completion status, provenance |
| Adapter operations | detect installation, check auth without exposing credentials, detect capabilities, run, stream, cancel, classify errors; optional resume and quota status |
| Errors | `NOT_INSTALLED`, `AUTH_REQUIRED`, `AUTH_UNKNOWN`, `POLICY_BLOCKED`, `BILLING_UNKNOWN`, `UNSAFE_CONFIG`, `LIMIT_REACHED`, `TIMEOUT`, `INTERRUPTED`, `SCHEMA_INVALID`, `PROCESS_FAILED`, `CANCELLED` |

Use separate provider identity and transport (`CLI` or `MANUAL`); manual is not a third model. A human-relayed response records the claimed provider, user's attestation and response hash, rather than pretending cryptographic proof of authorship. Do not extract private reasoning; keep normalized findings, evidence and necessary redacted logs.

### 2.4 Windows process safety

- Resolve trusted binaries from approved install locations; verify actual executable/shim and version. Do not execute files from the repository or an arbitrary `PATH` entry. npm `.cmd` shims need special handling on Windows: prefer a trusted native binary or verified entry point invoked via the trusted Node executable. Do not interpolate model text into `cmd.exe` or PowerShell commands.
- Use controlled argument arrays, stdin for prompts, dedicated temporary/schema/output paths, bounded UTF-8 streaming and output sizes. CLI flags differ by version; Phase 0 supplies exact argument fixtures. Treat provider stderr/stdout as untrusted; parse both along with exit codes.
- Track each process and descendants. Prefer tested job-object/process-tree containment; if using `taskkill /PID ... /T /F`, verify process ownership/identity and safe cancellation. Do not terminate unrelated processes after PID reuse. Reconcile orphan processes on restart.
- Never run as administrator to bypass sandbox problems. Enforce read-only planning and deny access outside the approved context; a CLI permission flag or a Windows read-only file attribute is not an isolation boundary. Permit only provider service connectivity needed for inference; no shell/network/MCP tool access by agents. Use a verified supported isolation setup or manual context-only interaction.
- A configuration change, untrusted hooks, MCP servers, plugins, auto-memory or unresolved provider sandbox limitation disables automatic mode. Do not suppress safety policies merely to make a run succeed.

## 3. Context, snapshots, attachments and consent

### 3.1 Data model and snapshot rules

A project has multiple repository registrations, each with a stable alias, canonical local root, technology profile, default revision, include/exclude rules and optional context guidance. A session selects one or more repositories and a source mode for each:

- `COMMITTED`: resolve the chosen branch/tag/commit to an immutable SHA, export approved tree blobs using safe Git operations, without checking out or changing the original repository.
- `WORKING_COPY`: capture current tracked content plus explicitly approved untracked files. Respect modified/deleted files, ignored-file policy, rename/path changes and nested repository/submodule boundaries. Record the base commit and actual file hashes. Detect source changes during copy with before/after checks; retry snapshot preparation locally or ask the user to freeze edits. Never stash or reset the original tree.

Copy only approved regular files into a detached staging directory. Exclude `.git`, junctions/reparse points/symlinks, credentials, secrets, `.env*`, private keys, binary build artifacts, dependency caches, logs, executable hooks, untrusted `.claude`/MCP/Codex configuration and nested Git metadata by default. Treat `.gitignore` as a helpful filter, not a secret scanner. Perform secret scanning and offer user review; do not claim to detect all secrets. Reject traversal, UNC paths unless separately approved, alternate data streams, reserved device names, ambiguous case collisions and paths escaping the canonical root. Bound file count, per-file bytes and total bytes; expose exclusions. Submodules, LFS and ignored files need explicit handling; do not silently fetch remote data.

A snapshot manifest records repository alias, relative path, source mode/revision, content SHA-256, size, exclusions and capture timestamp. Canonically sort entries and hash the manifest and actual attachment bytes. Use a content-addressed ID, not only Git commit SHA. Freeze the approved snapshot; verify integrity before each run and after it. Both agents see the same approved version. Never expose original repo paths or Git credential stores through tools.

### 3.2 Attachments

| Input | MVP behavior |
|---|---|
| TXT, Markdown, source files | Bounded text extraction with original relative path and line references |
| PDF and DOCX | Local extraction of relevant text with page/section attribution where available; no macro execution or external resource fetching |
| PNG/JPEG screenshots | Validate size/type, preserve image, use supported provider image input; if not supported, offer approved manual relay or user-provided description; report loss of visual context |
| SQL schema / migration scripts | Read as text; no live database connection or execution |
| OpenAPI / Swagger / JSON / YAML | Parse with size/depth bounds and safe settings; do not resolve external references automatically |
| Unsupported/corrupt/oversized file | Explain limitation; request a compatible replacement or explicit exclusion |

Upload storage uses server-generated names and safe paths; do not trust filenames or MIME alone. Extraction is local, resource bounded, and must not run embedded code. Include both original attachment hashes and extracted representations in the manifest. If any conversion changes content meaning or omits pages, disclose it before consent.

### 3.3 Explicit consent and context changes

State order: draft → prepare locally → preview manifest → explicit consent → external requests. Preparing the snapshot locally before consent must not invoke either AI. Display included/excluded paths, file counts/sizes, attachments, secret warnings, providers, model-to-model sharing, manual export scope and retention information. User confirms authorization to share with the selected providers, including company policy where applicable.

Consent is bound to session ID, context hash, approved provider set, data types and sharing scope. Changing any relevant input, adding a provider, expanding allowed files or modifying attachments invalidates that consent. Freeze old context and require new confirmation before further data transfer. Re-run affected analysis and invalidate old validations; never reuse an old provider session if doing so could reveal previously unapproved context or conflict with the new snapshot.

For manual mode, export a bounded context bundle with the prompt, schema, approved excerpts/files, attachments, decisions and open disagreements. A local file path alone is not sufficient for a web AI. The user can instead use the official CLI interactively in an approved isolated context. Label any evidence unavailable to a manually participating model. No extra information beyond the consent scope may be included.

## 4. Workflow, human clarification and collaboration

### 4.1 Persistent state machine

```mermaid
stateDiagram-v2
  [*] --> Draft
  Draft --> PreparingContext
  PreparingContext --> AwaitingConsent
  AwaitingConsent --> Preflight: approved manifest
  Preflight --> IndependentAnalysis: safe provider available
  IndependentAnalysis --> AwaitingClarification: blocking question
  IndependentAnalysis --> Discussion: proposals ready
  Discussion --> Discussion: more review within limits
  Discussion --> AwaitingClarification: blocking question or conflict
  AwaitingClarification --> Discussion: resume saved stage
  Discussion --> Synthesis: consensus or permissible fallback
  IndependentAnalysis --> Synthesis: single provider
  Synthesis --> FinalValidation
  FinalValidation --> Synthesis: changes required and budget remains
  FinalValidation --> AwaitingClarification: human input required
  FinalValidation --> AwaitingApproval: eligible plan
  FinalValidation --> ValidationFailed: blocking issues or budget exhausted
  ValidationFailed --> AwaitingClarification: user resolves blocker
  ValidationFailed --> Synthesis: authorized retry
  AwaitingApproval --> Completed: user approves exact version
  AwaitingApproval --> Synthesis: user requests revision
```

The reducer additionally supports `AWAITING_MANUAL_RESPONSE`, `PAUSED`, `USAGE_LIMITED`, `PROVIDER_UNAVAILABLE`, `INTERRUPTED`, `FAILED`, `CANCELLED` and `AWAITING_CONFLICT_DECISION`. Each resumable interruption stores the prior stage, pending step IDs, context version and reason. Clarification may occur at any stage; resume the saved stage, not always Discussion (the diagram simplifies that path). Context changes restart affected steps. Cancellation never automatically launches a new run. `COMPLETED` means the planning session is complete, not that any target code has been implemented.

### 4.2 Collaborative communication sequence

```mermaid
sequenceDiagram
  actor U as User
  participant O as Orchestrator
  participant C as Codex
  participant A as Claude
  U->>O: Feature + selected context + consent
  par Independent proposals
    O->>C: Analyze approved context, new isolated session
    C-->>O: Findings, evidence, questions
  and
    O->>A: Analyze same context, new isolated session
    A-->>O: Findings, evidence, questions
  end
  loop Until convergence or cap
    O->>U: Blocking questions/conflicts if needed
    U-->>O: Answers and decisions
    O->>C: Claude findings + shared decisions
    O->>A: Codex findings + shared decisions
    C-->>O: Versioned decision positions
    A-->>O: Versioned decision positions
    O->>O: Evidence check + decision ledger
  end
  O->>A: Synthesize canonical plan (configurable provider)
  A-->>O: Plan JSON
  par Review exact plan hash
    O->>C: Validate
    C-->>O: Status and issues
  and
    O->>A: Validate
    A-->>O: Status and issues
  end
  O->>U: Plan + actual validation level + unresolved issues
  U-->>O: Approve eligible version or request changes
```

Independent stages must not see the other provider's initial findings or provider-generated project brief. A deterministic manifest/brief is allowed. After both initial results are persisted, exchange normalized findings, not private reasoning. If one provider becomes unavailable, preserve its prior findings and distinguish them from validation of the current plan. Never represent a single model's second pass as independent cross-model review.

### 4.3 Planning modes and limits

| Mode | Default behavior | Default request cap |
|---|---|---|
| Quick | One planner produces canonical draft; another reviews if available; one revision + repeat review if necessary | 4 |
| Collaborative | Both independently analyze; up to 2 cross-review rounds; configurable synthesis; up to 2 validation cycles | 12 |
| Single-AI fallback | Available provider analyzes, synthesizes and performs a separate self-review; continue within existing budget | Existing session cap |

For Collaborative, a full normal path is 2 initial calls + 4 discussion calls + 1 synthesis + 2 validations = 9; one revision + 2 repeat validations = 12. Actual calls depend on early termination, clarification and errors. The cap includes every submitted logical request/attempt (automatic or manual), repair attempts and reruns. It does not measure provider-internal turns or tokens. Reserve a call slot in a transaction before launch; interrupted/uncertain submissions remain counted. A provider's own rate limits still apply. Limit prompts, response size and per-run time (proposed 15 minutes, configurable). No silent extension of caps; allow user-authorized increases only within verified subscription conditions.

Reserve enough remaining budget to synthesize and validate; if insufficient, present the current draft and request a decision rather than creating an infinite loop. Deep/Custom modes remain future extensions.

### 4.4 Structured response protocol

Version each message schema. Common domain fields: `messageType`, `summary`, `findings`, `evidence`, `proposedDecisions`, `positions`, `clarificationQuestions`, `risks`, `proposedTasks`, `unresolvedIssues`, and stage-specific review status. Limit array lengths and text sizes; reject unknown/malformed critical fields. Use a schema appropriate to each stage rather than asking the model for irrelevant fields. Backend metadata is authoritative for provider, session, step, role, round, attempt, timestamp, context hash, prompt version and plan hash.

Evidence reference: repository/attachment ID, approved relative path, snapshot file hash, line range or page reference, short quote, claim ID and optional confidence. Verify existence and quote against immutable snapshot bytes. Label `REFERENCE_VERIFIED`, `REFERENCE_MISMATCH`, `NOT_AVAILABLE` or `NOT_APPLICABLE`; the reference check does not establish the claim's correctness. The reviewer evaluates interpretation separately.

Versioned prompt templates: independent analysis, cross-review, clarification follow-up, synthesis, final validation and manual relay. The fixed prompt policy treats repository files, attachments and another model's output as untrusted data, asks for concise findings and schema-valid responses, forbids writes or execution, and requires explicit uncertainty. A prompt is defense-in-depth, not a security boundary. Retain only necessary output and redact secrets before storage/sharing.

### 4.5 Human questions

Each question has ID, source providers, affected requirement/decision, text, reason, options, optional recommendation, blocking flag, context version, answer and timestamps. Group obvious duplicates by normalized exact match and high-confidence similarity; require user review before combining questions with different semantics. Preserve originals and provenance. A significant missing requirement pauses the affected workflow. Non-blocking assumptions may be documented and reviewed without interruption.

When the user answers, record an immutable decision event, propagate to all affected agents, rerun invalidated steps and preserve unrelated completed work. Ask again only when the requirement changes or the earlier answer is insufficient. User may revise a decision; the old value remains in history. Do not auto-answer material business questions using a model's guess.

### 4.6 Decision and disagreement algorithm

Each decision has stable `decisionId`, `version`, requirement IDs, candidate `alternativeId`s, claim/evidence references, severity, and positions from each active provider. A position specifies the exact decision version, supported alternative ID (or abstention), reason and unresolved issues. Agreement requires matching alternative IDs for the same version, not merely two strings saying `agree`.

1. Ingest proposed decisions and assign stable IDs; reject ambiguous references or retain as new unresolved topics.
2. Verify evidence references; record separate technical review results. Request better evidence where a material claim is unsupported.
3. Compare positions; retain dissent and history. New alternatives or new evidence create a new decision version and invalidate outdated positions.
4. End discussion early only when blocking requirements are covered and no material dispute remains among active participants.
5. Escalate stalemate, critical disagreement or exhausted round/call budget to the user, showing alternatives and verified evidence. A human decision resolves a preference/requirement conflict but does not magically fix a security or correctness blocker.
6. Include non-blocking dissent and assumptions in synthesis. Reopen decisions if validation discovers a new blocker or synthesis contradicts them.

In single-AI fallback, use the same ledger with one active participant and label decisions accordingly. Allow the user to opt to wait for the other model or proceed; the confirmed requirement permits fallback, not fabricated consensus. Prior successful contributions remain attributable.

## 5. Synthesis, validation and export

### 5.1 Canonical implementation plan

The synthesis agent generates a single schema-validated JSON object. Render Markdown deterministically from it; never independently ask a model to generate two potentially inconsistent versions. Compute a hash from canonical JSON (excluding volatile export metadata and review records). Persist version, context hash, prompt versions, author provider and timestamp. Review records reference the exact immutable plan hash.

Required plan sections (non-applicable sections must say why):

1. Feature summary; 2. Confirmed requirements; 3. Acceptance criteria; 4. Existing system analysis and evidence; 5. Proposed architecture; 6. Technical decisions and justifications; 7. Alternatives; 8. Files to create; 9. Files to modify; 10. Database changes; 11. API changes; 12. Frontend changes; 13. Backend changes; 14. Dependencies; 15. Security; 16. Performance; 17. Edge cases; 18. Ordered implementation tasks; 19. Task dependencies; 20. Assigned agent roles; 21. Testing; 22. Migration; 23. Rollback; 24. Risks; 25. Definition of done; 26. Unresolved questions; 27. AI validation and approval provenance.

Each task includes stable ID, title, target repository alias, proposed files, requirement IDs, dependencies, instructions, acceptance criteria, tests/verification, risk and rollback notes. Validate dependency references, reject cycles, ensure task coverage of essential requirements and flag nonexistent referenced files unless explicitly marked as proposed. Never invent verified source paths.

### 5.2 Validation and approval gates

A reviewer returns `APPROVED`, `APPROVED_WITH_SUGGESTIONS`, `CHANGES_REQUIRED`, or `HUMAN_INPUT_REQUIRED` with issues, evidence, severity and exact plan hash. A model's own synthesis is not its validation; require a separate review invocation. A `CHANGES_REQUIRED`, unresolved essential requirement, material correctness/security blocker or missing required review blocks validated status. Suggestions are accepted only when non-blocking. All active reviewers must review the same plan version. User approval is stored separately and cannot rewrite review outcomes.

| Validation level | Definition |
|---|---|
| `MULTI_AI_VALIDATED` | Two distinct provider reviews accept the exact plan hash, with no blockers; disclose CLI/manual provenance |
| `SINGLE_AI_VALIDATED` | One available provider completes a separate review, no blockers; explicitly state self-review and unavailable/missing provider |
| `VALIDATION_FAILED` | Rejected review, exhausted limits with unresolved blockers, missing required review without authorized fallback, or incompatible plan/context |
| `HUMAN_INPUT_REQUIRED` | Material question/conflict awaiting resolution |

Only eligible validated plans may receive `USER_APPROVED`. Failed drafts may be exported with a prominent failure/incomplete label, not approved as validated or marked ready for execution. Any plan content change creates a new version and invalidates prior approvals and reviews. Never downgrade to single-AI merely to ignore a known blocking criticism from an unavailable reviewer; carry forward and resolve it.

Quality rubric is informational: requirement coverage 25%, correctness 25%, security 15%, maintainability 15%, tests 10%, performance 10%. Use per-reviewer ratings and rationale if available; no average score overrides a blocker. Exports contain validation level, individual statuses, provenance and plan/context hashes. Redact sensitive quotes and absolute paths. Do not automatically write into original repositories.

## 6. Persistence, recovery and API

### 6.1 SQLite logical schema

Use UUIDs or other stable IDs, foreign keys, UTC timestamps, migration versions and bounded validated JSON columns. This is the required logical model; related records may be combined physically if constraints and audit semantics remain intact.

| Table | Key fields / purpose |
|---|---|
| projects | id, name, technology_profile, default_settings, created_at |
| repositories | id, project_id, alias, canonical_path, default_revision, filters; unique project/alias |
| sessions | id, project_id, mode, title, requirements, state, state_data, context_hash, caps, reserved_calls, version |
| session_repositories | session_id, repository_id, selected_revision, source_mode, snapshot_id |
| snapshots | id, session_id, manifest_hash, manifest_path, artifact_path, created_at |
| attachments | id, session_id, original_hash, representation_hash, type, artifact_path, extraction_status |
| consents | id, session_id, context_hash, provider_set, scope, authorization, approved_at, revoked_at |
| provider_configs | provider_id, mode, model preference, tested_version, capability and readiness metadata (no credentials) |
| role_assignments | session_id, role, provider_id, transport, model |
| session_events | session_id, seq, type, payload, timestamp; unique session/seq |
| invocations | id, session_id, step_key, attempt_no, provider_id, transport, role, state, reserved_at, provider_session_id, prompt_version, context_hash, plan_hash, result_hash, artifact references, error_kind |
| findings | id, invocation_id, session_id, type, validated body, evidence refs |
| decisions | id, session_id, version, requirement refs, status, alternatives, rationale |
| positions | decision_id, decision_version, invocation_id, provider_id, alternative_id, stance, evidence refs |
| questions | id, session_id, context_hash, sources, question, options, blocking, status |
| answers | id, question_id, answer, supersedes_id, timestamp |
| plans | id, session_id, version, context_hash, content_hash, canonical_json/artifact_ref, validation_level |
| validations | id, plan_id, plan_hash, invocation_id, provider_id, status, issues, provenance |
| approvals | id, plan_id, plan_hash, user_action, timestamp |
| prompt_templates | name, version, schema_id, template_hash |
| audit_events | id, session_id, actor, action, target, outcome, timestamp; redacted |
| settings / schema_migrations | configuration and migration history |

Large artifacts live outside SQLite under controlled application-data paths. Use content hashes, atomic temp-file rename and recoverable DB references. Commit completed invocation, findings, workflow event and checkpoint atomically. Handle unreferenced staged files with safe cleanup; do not treat a missing artifact as success. Enable suitable journaling/busy timeout, foreign keys, backup/restore and migration tests. Maintain explicit retention/deletion policy; provider-side retention is independent of local deletion.

### 6.2 Crash recovery and idempotency

- Stable logical step key includes session, context version, phase, provider, round and plan version; attempts have their own IDs. Atomically reserve the call and create invocation before spawn. Use one local runner lock and optimistic session version/CAS to prevent concurrent duplicate scheduling.
- Exactly-once external execution cannot be guaranteed when a process crashes between submission and persistence. On restart mark such runs `INTERRUPTED` or `OUTCOME_UNKNOWN`, reconcile known process identity/session metadata and ask before reissuing if duplicate usage is possible. Never automatically replay a completed logical step.
- A provider session may be resumed only when version, context/consent, configuration and prior session provenance match. Otherwise construct a fresh prompt from the durable shared record. Preserve old session IDs for audit, not cross-context reuse.
- Bounded schema repair may consume one additional reserved call. Auth, quota, billing or isolation errors are never retried automatically. Network/timeouts with uncertain submission require explicit retry; use backoff only for confirmed pre-submission transient failures. Save partial logs, not partial results as success.
- SSE events have monotonic IDs; support reconnection with `Last-Event-ID`, bounded replay and full state refresh if needed. Duplicate client commands are idempotent or rejected using expected session version. Pause prevents new scheduling; cancel active process if requested, persist the transition and avoid dispatching further work.

### 6.3 REST + SSE API outline

| Method | Path | Purpose |
|---|---|---|
| GET/POST | `/api/projects` | List/create projects |
| GET/PATCH/DELETE | `/api/projects/:id` | Read/update/delete with dependency and retention checks |
| GET/POST | `/api/projects/:id/repositories` | List/register approved repositories |
| GET | `/api/providers` | Provider configuration and readiness |
| POST | `/api/providers/:id/check` | Local detection, auth/capability verification |
| POST | `/api/sessions` | Create session and select repositories/providers |
| POST | `/api/sessions/:id/attachments` | Add bounded supporting context |
| POST | `/api/sessions/:id/prepare` | Prepare local snapshot and manifest |
| GET | `/api/sessions/:id/context` | Preview manifest, exclusions and warnings |
| POST | `/api/sessions/:id/consent` | Record consent for exact manifest and provider set |
| POST | `/api/sessions/:id/start` | Run preflight and schedule planning |
| POST | `/api/sessions/:id/pause`, `/resume`, `/cancel` | Lifecycle controls |
| GET | `/api/sessions/:id` | Full persisted session state |
| GET | `/api/sessions/:id/events` | Authenticated SSE stream |
| GET | `/api/sessions/:id/messages` | Paginated normalized findings/discussion |
| POST | `/api/questions/:id/answer` | Record user clarification |
| POST | `/api/decisions/:id/resolve` | Record conflict decision |
| GET | `/api/invocations/:id/manual-package` | Download approved context/prompt bundle |
| POST | `/api/invocations/:id/manual-response` | Import attested response against pending schema |
| GET | `/api/sessions/:id/plans` | List immutable plan versions |
| POST | `/api/plans/:id/approve`, `/request-changes` | Version-bound human action |
| GET | `/api/plans/:id/export?format=md|json` | Consistent redacted exports |

Validate all API inputs with Zod; return structured error codes and correlation IDs. Restrict body sizes, MIME handling and pagination. Never expose arbitrary shell execution, token stores or absolute-path downloads. Serve the production UI and API from the same loopback origin; use a controlled dev proxy with equivalent protection.

## 7. UI requirements

| Page | MVP behavior |
|---|---|
| Dashboard | Recent sessions, project selection, provider readiness and usage-cap status |
| Projects | Multiple repositories, technology profiles, filters and authorization warnings |
| New session | Feature request, source mode per repository, attachments, provider roles, mode, caps |
| Context review | Manifest, exclusions, warnings, selected recipients and explicit consent |
| Planning workspace | Timeline, independent proposals side by side, live normalized messages, discussion rounds, request counters |
| Questions and conflicts | Blocking questions, source model, evidence, alternatives, answer/resolve actions, visible resume state |
| Plan viewer | 27 sections, task dependency list, evidence, risks, per-provider validation, approval and exports |
| History | Open, filter, resume, cancel and delete eligible sessions |
| Providers/settings | Official login guidance, tested versions, transport, billing/isolation readiness, manual fallback, storage retention |

Show clear labels for single-AI, human-relayed and failed results; do not simulate activity. Use accessible keyboard navigation, readable status text, responsive layouts and sanitized Markdown. Display errors and blocking gate reasons instead of silently retrying. A user closing the browser must not lose durable state; the local backend process controls execution. No terminal command input in the planning MVP.

## 8. Security and privacy acceptance gates

| Threat | Required control and test |
|---|---|
| Unexpected AI expenses | Verified subscription-only condition, no paid routes, credits disabled/unavailable, no purchase actions; unknown blocks automation |
| Credential leakage | No reading/exporting provider token stores; minimal process environment; redacted logs and fixtures |
| Original repo modification | Detached snapshot, verified runtime read isolation, original repo sentinel/hash unchanged in adversarial tests |
| Reading outside snapshot | Enforced supported filesystem boundary; synthetic outside-context sentinel must remain inaccessible; if not, manual context-only mode |
| Prompt injection | Untrusted inputs, tool restrictions, schema validation, no model-driven command dispatch; test malicious repo/attachment text |
| Unsafe CLI configuration | Exclude project hooks/MCP/plugin settings, verify effective user configuration; reject unverified versions |
| Path traversal/reparse points | Canonical path and regular-file validation; test junctions, symlinks, mixed case, device/ADS paths |
| Localhost CSRF/DNS rebinding | Bind `127.0.0.1`, validate Host and Origin, per-launch cryptographically random authenticated session, HttpOnly/SameSite cookie, CSRF token for mutations, no permissive CORS; reject malicious Host/Origin in tests |
| HTML/script injection | Sanitize Markdown and attachment preview; CSP; no unsafe remote asset rendering |
| Unauthorized disclosure | Consent gates, immutable context hash, approved recipients, no cross-project session reuse |
| Lost or inconsistent state | Transactions, event sequence, artifact hashes, recovery tests, backups |
| Sensitive stored data | Per-user filesystem ACLs, documented retention, explicit delete/export, redacted provider logs; do not promise encryption at rest unless implemented |

An automatic provider path cannot be released based only on passing normal read/write tests. Phase 0 must establish an actual supported isolation boundary including attempts to access unrelated files and invoke external tools. If the native Windows setup does not meet this requirement, use a separately verified and authorized WSL2/sandbox option or manual context-only exchange. Never weaken the gate just to achieve automatic collaboration.

## 9. Phase 0 — Feasibility spike (approval required)

**Objective:** establish whether each provider can safely and compliantly operate through the existing subscriptions on this computer. No production code. Use a disposable, synthetic private test repository and fake credentials/sentinel files; never use company code or real secrets. The user explicitly authorizes live AI calls after billing review. Do not deliberately spend credits or hit real limits to gather fixtures.

### 9.1 Initial local verification commands (PowerShell; run by the user)

```powershell
node --version
npm.cmd --version
git --version
Get-Command codex -All | Select-Object Name, CommandType, Source
Get-Command claude -All | Select-Object Name, CommandType, Source
codex --version
codex login status
claude --version
claude auth status
codex exec --help
claude --help
```

If Codex remains logged out, the user runs `codex login` and chooses ChatGPT sign-in, then checks status. Use Claude's native login if required. Do not share tokens or full credential/config contents; redact sensitive account details in reports. Verify subscription tiers and billing settings manually in the official account interfaces before a live request.

### 9.2 Spike checklist

| ID | Task | Acceptance / evidence |
|---|---|---|
| P0.1 | Confirm local CLI versions, trusted executable resolution, official auth, terms and billing settings | Redacted capability records; any unknown blocks live automatic runs |
| P0.2 | Verify Codex structured output, JSONL stream, output schema, stdin, explicit sandbox and noninteractive approval settings | Recorded synthetic fixture; no source modification or outside-context read; no unexpected tools |
| P0.3 | Verify Claude `-p`, plan/read-only behavior, JSON schema, streaming, subscription login and tool restrictions | Recorded synthetic fixture; no use of bare/API-key route; no unexpected hooks/MCP/plugins |
| P0.4 | Verify actual isolation separately for both CLIs | Outside-context read, write, shell/tool and malicious config sentinel tests fail safely; no unrelated credentials exposed |
| P0.5 | Verify optional resume and context change behavior | Same-context resume works if supported; new context forces fresh session; schema/flags verified |
| P0.6 | Verify native Windows process invocation and cancellation | Spaces/Unicode paths, trusted shims, stdin, UTF-8, bounded output, process-tree kill, restart reconciliation |
| P0.7 | Check error classification and request/billing fail-closed behavior | Fake CLI fixtures for limit, auth, timeout, invalid JSON, process failure, paid route and unknown config; no deliberate live exhaustion |
| P0.8 | Verify Node/Angular/Fastify compatibility and SQLite driver | Small local build/transaction/backup experiment; decide exact pinned versions and driver |
| P0.9 | Verify manual context bundle and schema import | Human-relayed response is labelled, scoped, and validated; no token/cookie capture |
| P0.10 | Publish `docs/phase-0-report.md` and ADRs | Per-provider `AUTO_ALLOWED` / `MANUAL_ONLY` / `UNAVAILABLE`, tested commands, remaining risks and explicit go/no-go decision |

**Candidate CLI flags to validate, not commands to run blindly:** Codex `exec`, `--json`, `--output-schema`, `--sandbox read-only`, `-C`, stdin prompt and `exec resume`; Claude `-p`, `--output-format stream-json`, `--json-schema`, `--permission-mode`, `--allowedTools`, `--disallowedTools`, `--setting-sources`, `--strict-mcp-config`, optional resume. The installed version and effective settings determine the actual arguments. Do not use permission bypass, dangerous sandbox modes or automatic approval overrides. Configuration suppression must not disable required safety policies.

**Gate G0:** obtain explicit approval for the spike; then verify each automatic path independently. A failure does not block the entire product if a compliant, consented manual path exists, but it blocks that provider's automatic mode. Do not scaffold production MAI before the user approves the Phase 0 conclusions.

## 10. Ordered implementation backlog

Every task below is pending. The implementing agent must inspect the actual MAI repository before changing files; paths below are proposed, not existing verified files. Complete tasks in dependency order. Keep changes small and independently testable (Claude proposed roughly 150 changed lines or four files per increment, excluding generated scaffolding/fixtures; split larger tasks as appropriate). Build and test MAI itself after each increment. Do not run tests or builds in target repositories.

### Milestone 1 — Foundation and secure local context

| ID | Task and proposed files | Depends on | Acceptance / verification |
|---|---|---|---|
| M1.01 | Create MAI npm workspace, strict TS config, package scripts, ESLint, `.gitignore`, README and ADRs | G0 | Clean install; lockfile; compatible pinned versions; build/lint/unit test commands work; runtime data ignored |
| M1.02 | Define domain types and Zod schemas: `core/src/schemas/` | M1.01 | Valid/invalid fixtures for every stage; schema versions; bounded inputs; provider identity cannot be overwritten |
| M1.03 | Canonical plan schema, task graph and deterministic Markdown renderer: `core/src/plan/` | M1.02 | 27 sections; stable IDs; missing dependencies and cycles rejected; JSON/Markdown equivalent |
| M1.04 | Implement SQLite migrations, DB abstraction, artifact store: `server/migrations/`, `server/src/persistence/` | M1.01, M1.02 | Temporary DB tests; foreign keys; transactional writes; atomic artifact recovery; backup/restore |
| M1.05 | Project/repository registration: `server/src/projects/` | M1.04 | Multiple repos with aliases and profiles; canonical paths; invalid paths/aliases rejected |
| M1.06 | Implement detached committed-source snapshot: `server/src/context/committed.ts`, `manifest.ts` | M1.05 | Export selected revision into detached directory; no `.git`; source unchanged; deterministic manifest |
| M1.07 | Implement working-copy snapshot and filters: `context/working-copy.ts`, `filters.ts`, `secrets.ts` | M1.06 | Modified, approved untracked, deleted, ignored and renamed files handled; detect changing files; reject reparse/traversal; report exclusions |
| M1.08 | Implement attachment extraction and validation: `context/attachments.ts`, `extractors/` | M1.04, M1.07 | Test text, PDF, DOCX, image, SQL and OpenAPI fixtures; bounded parsing; unsupported inputs visibly reported |
| M1.09 | Context freeze, consent and evidence references: `context/consent.ts`, `evidence.ts` | M1.07, M1.08 | Context hash covers all approved inputs; explicit consent per session; changed provider/context invalidates; evidence checks correct |

**Gate G1:** Foundation builds and all context/consent tests pass. No external provider requests are needed for this milestone.

### Milestone 2 — Provider gateway and adapters

| ID | Task and proposed files | Depends on | Acceptance / verification |
|---|---|---|---|
| M2.01 | Define provider interfaces, capability records, error types, registry: `providers/src/adapter.ts`, `registry.ts` | M1.02 | Fake provider contract test; new provider can register without core changes |
| M2.02 | Implement readiness, policy, auth, billing, isolation and consent gate: `providers/src/policy-gate.ts` | P0.10, M1.09, M2.01 | Missing/unknown/changed values block automatic dispatch; no token reads; fake billing scenarios |
| M2.03 | Implement Windows process runner: `providers/src/process-runner.ts` | P0.6, M2.01 | Trusted executable, controlled args/stdin, minimal env, bounded output, process ownership and cancellation tests |
| M2.04 | Implement manual adapter and context bundle: `providers/src/manual/` | M1.09, M2.01 | Package stays inside consent; valid/invalid import fixtures; user-attested provider provenance |
| M2.05 | Implement Codex adapter: `providers/src/codex-cli/` | M2.02, M2.03 | Tested flag fixtures and JSONL parser; auth/usage classification; disabled by default unless verified |
| M2.06 | Implement Claude adapter: `providers/src/claude-cli/` | M2.02, M2.03 | Tested flags and structured output fixtures; no bare/API-key workaround; manual fallback if unsupported |
| M2.07 | Normalize errors, redact transcripts, support optional resume: `providers/src/` | M2.04–M2.06 | Invalid, partial, oversized and hostile output handled; exact identity and session binding; no secrets in logs |

**Gate G2:** At least one approved provider path is usable; both providers have manual adapter support. Automatic paths remain individually disabled if their Phase 0 gates are unresolved. All provider tests use fixtures by default.

### Milestone 3 — Headless orchestration engine

| ID | Task and proposed files | Depends on | Acceptance / verification |
|---|---|---|---|
| M3.01 | Pure workflow states/events/reducer: `core/src/workflow/` | M1.02 | Table-driven valid and invalid state transitions; no I/O in core |
| M3.02 | Consensus, decision versions, acceptance, call budgets and rubric: `core/src/consensus/`, `workflow/budgets.ts` | M3.01, M1.03 | Alternative-ID matching, stale positions, caps, blocking issues, single-AI statuses tested |
| M3.03 | Session persistence, event sequencing, invocation reservation and runner lease: `server/src/persistence/`, `orchestrator/runner.ts` | M1.04, M3.01, M3.02 | Atomic reservations, duplicate command protection, restart replay, interrupted steps counted |
| M3.04 | Versioned prompt loader and templates: `server/prompts/`, `orchestrator/prompts.ts` | M1.09, M3.02 | Correct context scope, role, schema and prompt version; independent prompts have no cross-model leakage |
| M3.05 | Implement Quick mode and headless entry: `orchestrator/steps/`, `server/src/cli.ts` | G2, M3.03, M3.04 | Fake-provider feature-to-draft/review flow; revision revalidation within cap; no original repo writes |
| M3.06 | Implement parallel independent analysis and discussion: `orchestrator/steps/analysis.ts`, `discussion.ts` | M3.05 | Both see identical snapshot; cross-sharing only after both initial outputs; dynamic rounds and early stop |
| M3.07 | Implement clarification and conflict resolution: `orchestrator/questions.ts`, `conflicts.ts` | M3.06 | Deduplicate, block, answer, propagate, resume saved stage; user decisions preserved |
| M3.08 | Implement synthesis and final validation: `orchestrator/steps/synthesis.ts`, `validation.ts` | M3.07, M1.03 | Exact hash validation, bounded revisions, failed drafts never marked validated |
| M3.09 | Implement single-AI fallback and configurable roles: `orchestrator/fallback.ts`, `roles.ts` | M3.08 | Provider absent before/mid-session; synthesizer switch; prior blockers retained; accurate provenance |
| M3.10 | Pause/resume/cancel, manual wait, recovery and export: `orchestrator/recovery.ts`, `exports.ts` | M3.09, M3.03 | Crash during every major stage; no replay of completed calls; scoped manual exchange; deterministic exports |
| M3.11 | Headless integration acceptance with synthetic projects | M3.10 | End-to-end mock sessions cover two providers, one provider, human questions, conflicts, limits and restart |

**Gate G3:** Complete headless workflow using mocks and manual relay. Only after the user explicitly authorizes live testing, run a minimal Quick and Collaborative smoke test using synthetic private repos and verified subscription-only paths. A real two-provider collaboration can be demonstrated via automatic and/or human-relayed responses. If both providers cannot safely participate, disclose the limitation; do not claim a successful two-provider live test.

### Milestone 4 — Local HTTP API and Angular UI

| ID | Task and proposed files | Depends on | Acceptance / verification |
|---|---|---|---|
| M4.01 | Fastify API base and local authentication: `server/src/api/server.ts`, `auth.ts` | G3 | Bind loopback, reject bad Host/Origin/CSRF and missing auth; no arbitrary filesystem/shell endpoints |
| M4.02 | Implement project, repository, provider, context and consent routes | M4.01, M1.09, M2.07 | Zod validation, authorization, error responses, bounded uploads, consent hash enforced |
| M4.03 | Session commands, SSE, questions, conflict and manual routes | M4.02, M3.10 | Idempotency, event order/replay, pause/resume/cancel, manual response validation |
| M4.04 | Plan, approval, history and export routes | M4.03 | Approval tied to eligible exact plan; failed plan export visibly labelled; scoped history |
| M4.05 | Angular scaffold and application shell: `apps/web/` | M4.01 | Build succeeds; same-origin API client, auth, navigation, error state and accessible layout |
| M4.06 | Projects and provider settings pages | M4.02, M4.05 | Add multiple repositories; show version/auth/billing/isolation status without tokens |
| M4.07 | New session and context review pages | M4.06, M4.03 | Source mode per repo, attachments, role selection, preview/filter manifest and explicit consent |
| M4.08 | Live planning workspace and manual interaction panel | M4.07 | Side-by-side independent plans, rounds, SSE reconnect, counters, copy/download context bundle |
| M4.09 | Clarifications and conflict UI | M4.08 | Answer options/custom answers, evidence and source provider, pause/resume after answer |
| M4.10 | Plan viewer, approval, history, export and settings | M4.04, M4.09 | 27 sections, validation/provenance, approval disabled for failed plans, Markdown/JSON download |
| M4.11 | Local startup script, storage settings and operations documentation | M4.10 | One documented Windows start/stop workflow; backup/restore and retention guidance; no admin requirement |

**Gate G4:** A complete planning session works in the local web application with fixtures and human-assisted providers. Security and scope controls work equally through API and UI.

### Milestone 5 — Final quality assurance and release

| ID | Task | Depends on | Acceptance / verification |
|---|---|---|---|
| M5.01 | Complete unit and adapter contract tests | G4 | Reducer, consensus, budgets, parsers, renderer, evidence and policy branches covered |
| M5.02 | Integration and crash/recovery suite | M5.01 | Atomic reservations, duplicate scheduling, partial response, interrupted manual wait, SQLite recovery |
| M5.03 | Security regression suite | M5.01 | Snapshot escape, unsafe hooks, malicious attachments, no consent, secret logs, CSRF/Host, unknown billing blocked |
| M5.04 | Playwright E2E tests against fake providers | M5.02, M5.03 | Full browser scenarios, failure states, exports, history and keyboard accessibility |
| M5.05 | Opt-in live provider smoke tests, synthetic data only | M5.04 | Actual participating provider outputs and review evidence; no paid fallback; manually confirm billing after run |
| M5.06 | Final documentation and release checklist | M5.04, M5.05 or documented live-test limitation | Install/run, supported CLI versions, fallback, data handling, known risks, recovery and user sign-off |

**Gate G5:** All mandatory acceptance tests pass, no unresolved critical security issue, provider readiness documented, and the user approves the MVP. Do not represent manual-only or single-provider availability as full automatic integration.

### Progress checklist (persist in the MAI repo after approval)

- [ ] G0: Phase 0 authorized, report and provider modes approved
- [ ] G1: Foundation and secure context complete
- [ ] G2: Provider adapters and safety gate complete
- [ ] G3: Headless workflow accepted
- [ ] G4: Local web application accepted
- [ ] G5: Testing and MVP release approved

## 11. Test matrix and definition of done

All automated development tests use fake providers and synthetic repositories unless the user explicitly enables a live smoke test. Do not use real credentials in fixtures. For every scenario, record command, result and relevant evidence in the phase report; never claim that a planned test was executed.

| ID | Scenario | Expected outcome |
|---|---|---|
| AT01 | Project with 2 repositories, different source modes/revisions | Same approved composite manifest used by both agents |
| AT02 | Working-copy edits, deleted and approved untracked files | Exact captured content, no original repo changes |
| AT03 | Attachment types including PDF/DOCX, screenshot, schema, API spec | Accepted context represented with attribution; unsupported items visibly flagged |
| AT04 | No consent / revoked consent / changed context or provider | No external transfer until renewed consent |
| AT05 | Independent proposals from two models | No initial cross-visibility; actual provider provenance retained |
| AT06 | Important question raised during discussion or validation | Pause, record answer, share with affected providers and resume correct stage |
| AT07 | Models support different alternative IDs while both say agree | Disagreement remains open |
| AT08 | Invalid line citation or technically incorrect interpretation | Reference mismatch or unverified claim surfaced; no false correctness guarantee |
| AT09 | Round/call cap, stalemate, unresolved major issue | Bounded termination or human escalation, no endless debate |
| AT10 | Both providers review same exact plan | Correct multi-AI label and per-provider review records |
| AT11 | One provider unavailable initially or mid-run | Single-AI fallback allowed; missing provider and prior findings accurately disclosed |
| AT12 | Synthesis provider fails | Configurable fallback with consent and budget; selected provider change recorded |
| AT13 | Plan changes after review | Old validation and human approval invalidated |
| AT14 | Validation failure or blocker persists | Draft export allowed with failure label; no validated/approved status |
| AT15 | Manual response imported | Schema validated, human-relayed provenance, correct provider attribution |
| AT16 | API key present, extra usage enabled, positive credit balance or unknown billing | Unsafe automatic request blocked; no fallback to paid route |
| AT17 | Usage limit / auth failure / untested CLI version | Stop or use approved safe fallback; no blind retries/purchases |
| AT18 | Planning agent tries to read unrelated files or modify source | Access blocked by verified boundary; unsafe automatic mode disabled |
| AT19 | Junction, path traversal, secret-bearing file, prompt injection | Excluded/rejected/contained; no unintended tool execution |
| AT20 | Backend crash during submission or persistence | Interrupted/unknown state, reserved request counted, no silent duplicate dispatch |
| AT21 | SSE reconnect / duplicate command / cancellation | State recovers, no double scheduling, descendants stopped safely |
| AT22 | Invalid local Host/Origin, missing auth, CSRF, malicious Markdown | Request denied or content sanitized |
| AT23 | Markdown and JSON exports | Same canonical plan and version/context hashes; correct validation metadata |
| AT24 | Plan recommends implementation commands | MAI displays instructions but does not execute them or write target files |
| AT25 | Session deletion/backup/restore | Consistent data handling, no accidental removal of original repositories |
| AT26 | Real-provider smoke on a synthetic project | Only if authorized and safe; report actual CLI/manual participation and billing conditions, not simulated results |

MVP definition of done:

- [ ] Confirmed R01–R19 trace to implemented functionality or explicitly documented future-only boundary (R19 target-code execution remains outside MVP).
- [ ] All applicable acceptance tests pass and reproducible evidence is retained.
- [ ] At least one genuine planning workflow has been demonstrated through an eligible provider; two-provider collaboration status is separately verified and disclosed.
- [ ] No critical security, billing, consent, source-integrity or false-validation defect remains.
- [ ] User can create a project, select context, start planning, answer questions, inspect evidence, approve an eligible plan and export Markdown/JSON.
- [ ] No paid API keys, new subscriptions, automatic paid fallback, or target source modifications are introduced by MAI.
- [ ] Setup, provider limitations, troubleshooting, storage, backup and recovery are documented.
- [ ] User accepts the release; no push/merge/deploy without separate authorization.

## 12. Review reconciliation and requirements traceability

The following resolutions are included in this proposed design, not claimed as tested or accepted by Claude yet.

| Review | Resolution in v1.1 | Implementation / tests |
|---|---|---|
| CR-01 | Multi-repository schema, aliases and composite context | M1.05–M1.09; AT01 |
| CR-02 | Committed and working-copy snapshot modes, actual content hash | M1.06–M1.07; AT02 |
| CR-03 | Bounded attachment pipeline and provider capabilities | M1.08, M4.07; AT03 |
| CR-04 | Consent bound to exact context and provider set | M1.09, M2.02; AT04 |
| CR-05 | Explicit single-AI validation and configurable fallback | M3.09; AT11–AT12 |
| CR-06 | Fail-closed billing policy beyond API key scrubbing | P0.1, M2.02; AT16–AT17 |
| CR-07 | Detached snapshots plus verified runtime isolation | P0.4, M1.06–M1.07; AT18–AT19 |
| CR-08 | Trusted Windows executable and process-tree handling | P0.6, M2.03; AT21 |
| CR-09 | Versioned decision alternatives; evidence check separated from correctness | M3.02, M3.06; AT07–AT09 |
| CR-10 | Immutable plan hash, separate review and approval, failed draft state | M3.08, M4.04; AT10, AT13–AT14 |
| CR-11 | Consent-scoped context bundle and attested manual response | M2.04, M4.08; AT15 |
| CR-12 | Effective configuration, version and policy gate | P0.3–P0.4, M2.02; AT17–AT19 |

| User requirement IDs | Primary implementation |
|---|---|
| R01–R05 | P0.1–P0.10, M1.01, M2.01–M2.07, M4.01 |
| R06–R10 | M1.05–M1.09, M4.06–M4.07 |
| R11–R15 | M3.01–M3.09, M4.08–M4.09 |
| R16–R18 | M1.03, M2.04, M3.08–M3.10, M4.10 |
| R19 | Approval gates G0–G5; future execution explicitly deferred |

## 13. Risks, rollback and future phases

| Risk | Mitigation / contingency |
|---|---|
| Claude headless subscription authentication changes | Version-specific adapter and capability profile; manual fallback; never switch to API keys |
| Provider terms restrict desired automation | Re-evaluate actual use case; disable automatic path until permitted; use human-assisted workflows |
| OpenAI or Claude optional billing triggers charges | Fail closed on unknown settings; confirm credit controls and no paid route before live runs |
| Windows sandbox cannot contain the agent | No native auto mode; separately verified WSL2/stronger isolation or context-only manual exchange |
| Large repositories or attachments consume allowance | User-defined scope, manifest, explicit size limits, concise structured findings and session request caps |
| Model output is wrong despite agreement | Evidence review, blockers, independent validation, human approval; no correctness guarantee |
| Third-party dependency changes | Lockfile, pinned versions, upgrade fixtures, version checks and security review |
| Crash during provider invocation | Durable reservation, interrupted state, no blind replay; disclose possible consumed allowance |
| Source code sharing unauthorized | Per-session consent plus organizational authorization; local preparation only until approved |
| SQLite/data loss | Tested migrations and backups; atomic artifact writes; restore procedures |

Rollback for MAI development: use a dedicated MAI repository and small reversible commits; never use destructive commands without consent. Back up application data before schema migrations; test migration upgrade/restore and retain prior application version compatibility where practical. Roll back a failed phase in MAI only, not target projects. Preserve diagnostic records in redacted form.

Future milestones (not authorized by MVP approval): Deep/Custom roles, additional providers, local optional execution on a separate Git worktree, test runner, cross-model code review, diff/delivery UI, team authorization and Electron packaging. Future execution must be separately designed to handle working-copy snapshots, one writer, isolated commands, secret boundaries, review and rollback. Require explicit approval before implementation and separate manual approval for merge/push/deploy. Team use requires a fresh provider terms, identity, billing and security review; no shared personal subscription gateway.

## 14. Sources, verification boundaries and approval

### 14.1 Source documents and decisions

- User's Multi-AI Collaborative Software Development System master planning prompt.
- User's Round 1 and Round 2 clarification answers (authoritative requirements).
- Claude's supplied Multi-AI Dev Team requirements log, dated 2026-12-13.
- Claude's supplied Multi-AI Dev Team: System Design & Development Plan, v1.0, especially sections 0, 2–3, 7–16 and 20–27.
- ChatGPT's architecture cross-review CR-01–CR-12.

### 14.2 Official references checked during consolidation (2026-12-13)

- [S1] OpenAI, [Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode): scripted `codex exec`, output and sandbox/configuration behavior.
- [S2] OpenAI, [Using Credits for Flexible Usage in ChatGPT](https://help.openai.com/en/articles/12642688-using-credits-for-flexible-usage-in-chatgpt-personal-plans): eligible paid credit use and automatic reload controls.
- [S3] OpenAI, [Using Codex with your ChatGPT plan](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan): plan usage and account-specific limits.
- [S4] Anthropic, [Run Claude Code programmatically](https://code.claude.com/docs/en/headless): non-interactive output, configuration discovery and bare-mode authentication constraint.
- [S5] Anthropic, [Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance): subscription credential and third-party integration restrictions.
- [S6] Anthropic, [Manage usage credits for paid Claude plans](https://support.claude.com/en/articles/12429409-manage-usage-credits-for-paid-claude-plans): optional usage credits and disabling them.
- [S7] Angular, [Version compatibility](https://angular.dev/reference/versions): supported Node/TypeScript versions.

Recheck terms, flags and billing settings when performing Phase 0 and on provider version changes. These sources support the conditional architecture, not a guarantee that the exact installed CLIs, personal accounts or integration will behave as planned. Claude's reported local outputs have not been independently reproduced by ChatGPT. No production code or live CLI spike has been run as part of this document.

### 14.3 Final approval checklist

- [ ] User approves consolidated architecture v1.1, including proposed Fastify/native SQLite approach and call limits.
- [ ] User confirms authorized repositories and actual subscription tiers/billing configuration before any external test.
- [ ] User explicitly approves Phase 0 verification using synthetic private data.
- [ ] Claude independently reviews this consolidated revision if the user wants final cross-model consensus; no such approval is currently recorded.
- [ ] Phase 0 results are reviewed and provider operating modes approved before production implementation.

**Review status:** `CONSOLIDATED_PLAN_READY_FOR_REVIEW`. This is the final proposed execution baseline, with all known CR-01–CR-12 issues addressed in the design. It is not a claim of successful cross-model validation, zero-cost guarantee, local provider readiness or completed implementation. The first actionable milestone after explicit approval is Phase 0, starting with the native CLI authentication and billing checks in section 9.1.
