# Multi-AI Planning System (MAI)

A local web app for Windows, macOS and Linux that makes **OpenAI Codex** and **Claude Code** work as a planning team. Each analyzes a feature request on its own, then they review each other's findings and settle disagreements with code evidence (escalating to you when needed). The output is one validated implementation plan, in Markdown and JSON.

- Uses your **existing subscriptions** through the official CLIs (`codex exec`, `claude -p`). No API keys, no paid fallback.
- **Planning only** in the MVP: it never edits the repositories it analyzes.
- A manual copy-paste mode covers any provider that can't be automated safely.

## Status

Design: plan v2.0 **approved**; v2.1 cross-platform amendment awaiting confirmation. Phase 0 (feasibility checks): **in progress**. Implementation: **not started**.

| Document | Purpose |
|---|---|
| [`docs/plan.md`](docs/plan.md) | Final combined plan v2.1 (architecture, security, backlog) |
| [`docs/phase-0-report.md`](docs/phase-0-report.md) | Phase 0 results so far |
| [`docs/progress.md`](docs/progress.md) | Approved and completed tasks, evidence log |
| [`docs/requirements-log.md`](docs/requirements-log.md) | Requirements, decisions, open questions |
| [`AGENTS.md`](AGENTS.md) | Rules for AI agents working on this repo |

## Prerequisites (for Phase 0)

- Windows, macOS or Linux, with Node.js 26 and Git
- Codex CLI, signed in with ChatGPT: run `codex login` yourself
- Claude Code, signed in with your Claude plan: run `claude auth status` to check
- Purchased credits / extra usage turned **off** in both accounts
