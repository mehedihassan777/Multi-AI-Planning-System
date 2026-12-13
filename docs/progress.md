# Progress Checklist

The single source of truth for **what is approved and what is done**. Plan details are in [`plan.md`](plan.md) §11–§12.

Rules:
- A task can start only when the user has approved it (mark `approved` in the Status column with a date).
- After finishing, set the status to `done`, then add an evidence entry (§3) that lists the commands run and their results.
- Items marked ✂ in the plan are split (e.g. M1.02a, M1.02b) here before work starts.

Status values: `pending` · `approved YYYY-MM-DD` · `in progress` · `done YYYY-MM-DD` · `blocked (reason)`

## 1. Gates

- [ ] Plan v2.0 approved by user
- [ ] G0: Phase 0 report approved; provider modes and OD-1 decided
- [ ] G1: Pure core complete
- [ ] G2: Context and consent complete
- [ ] G3: Provider gateway and adapters complete
- [ ] G4: Headless workflow accepted
- [ ] G5: Local web application accepted
- [ ] G6: MVP release approved

## 2. Tasks

| ID | Task | Status |
|---|---|---|
| P0.1 | CLI versions, executables, auth, billing attestation | pending |
| P0.2 | Codex headless verification | pending |
| P0.3 | Claude headless verification | pending |
| P0.4 | Isolation sentinel suite | pending |
| P0.5 | Resume and context-change behavior | pending |
| P0.6 | Windows process handling | pending |
| P0.7 | Error classification fixtures | pending |
| P0.8 | Toolchain + `node:sqlite` check | pending |
| P0.9 | Manual bundle round trip | pending |
| P0.10 | Phase 0 report + ADRs | pending |
| M1.01 | Workspace scaffold | pending |
| M1.02 | Stage schemas ✂ | pending |
| M1.03 | Plan schema + task graph | pending |
| M1.04 | Markdown renderer + plan hash | pending |
| M1.05 | Workflow reducer ✂ | pending |
| M1.06 | Decision ledger, termination, budgets ✂ | pending |
| M2.01 | DB layer + migrations ✂ | pending |
| M2.02 | Projects and repositories | pending |
| M2.03 | Path safety + filters | pending |
| M2.04 | Committed snapshot + manifest | pending |
| M2.05 | Working-copy snapshot ✂ | pending |
| M2.06 | Secret scan + guidance relocation | pending |
| M2.07 | Text-class attachments | pending |
| M2.08 | PDF/DOCX extraction | pending |
| M2.09 | Consent + evidence | pending |
| M3.01 | Adapter interfaces + registry | pending |
| M3.02 | Policy gate ✂ | pending |
| M3.03 | Windows process runner | pending |
| M3.04 | Manual adapter | pending |
| M3.05 | Codex adapter | pending |
| M3.06 | Claude adapter | pending |
| M3.07 | Normalization, redaction, resume | pending |
| M4.01 | Runner, reservations, events ✂ | pending |
| M4.02 | Prompt loader + templates | pending |
| M4.03 | Quick mode + `mai plan` | pending |
| M4.04 | Analysis + discussion ✂ | pending |
| M4.05 | Clarification + conflicts | pending |
| M4.06 | Synthesis + validation ✂ | pending |
| M4.07 | Single-AI fallback + roles | pending |
| M4.08 | Recovery, controls, export | pending |
| M4.09 | Headless acceptance suite | pending |
| M5.01–M5.11 | API and UI (see plan) | pending |
| M6.01–M6.06 | QA and release (see plan) | pending |

## 3. Evidence log

Add one entry per completed task, newest first.

```text
### <ID>: <title> (<date>, <agent>)
Commit: <sha>
Ran: <command> -> <result>
Read/reasoned: <what was checked by reading only>
Not checked: <what wasn't verified>
Reviewed by: <other model / user / none>
```
