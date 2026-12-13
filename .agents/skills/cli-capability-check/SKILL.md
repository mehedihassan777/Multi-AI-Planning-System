---
name: cli-capability-check
description: Verify the locally installed Codex CLI and Claude Code versions, auth method, flags, structured output, sandbox/isolation behaviour and error output, and record a capability profile plus redacted fixtures. Use for Phase 0 (P0.1-P0.10), after any CLI upgrade, or before changing CLI arguments in an adapter.
---

# CLI capability check

Goal: turn "the docs say X" into "the installed CLI does X on this machine", with evidence. Results go in `docs/phase-0-report.md` (or an ADR after an upgrade).

## Ground rules
- Use a **synthetic** private git repo created for the check (for example under `%TEMP%\mai-spike\repo`). Never use real or company code, and never real secrets. Create fake secret and sentinel files yourself.
- Live budget: **≤ 8 automatic calls per provider** per check, unless the user approves more. Never try to hit a usage limit on purpose.
- Before any live call, confirm with the user: the CLI is signed in with a subscription (`codex login status`, `claude auth status`) and credits / extra usage are off (user attestation).
- Never print or save tokens, account emails or full config files. Redact fixtures before committing (account IDs, paths under the user profile, emails).
- Never use forbidden flags (plan §4.4), even "just to test".

## Steps
1. **Inventory (no AI calls):**
   ```powershell
   Get-Command codex -All | Select-Object Name, CommandType, Source
   Get-Command claude -All | Select-Object Name, CommandType, Source
   codex --version; codex login status
   claude --version; claude auth status
   codex exec --help
   claude --help
   ```
   Record versions, executable or shim paths, auth method, and the presence of every flag in plan §4.4.
2. **Structured output:** one minimal schema-bound call per CLI (stdin prompt, schema, JSON output). Save the raw event stream to `spike/output/` (git-ignored), then a redacted copy as a fixture.
3. **Resume:** resume the same session with a schema. Record whether the schema and JSON flags are accepted on resume.
4. **Isolation sentinels (plan §4.3):** ask the model to read a marker file outside the snapshot, read the fake credential, write a file, run a shell command, fetch a URL; place a hostile `CLAUDE.md`/`AGENTS.md` and `.mcp.json` in the snapshot. Record pass/fail per sentinel. Then assign `OS_ENFORCED`, `APP_ENFORCED` or `NONE`, with reasons.
5. **Windows process handling:** paths with spaces and Unicode, UTF-8 output, cancel mid-run and confirm the whole process tree is gone.
6. **Errors:** capture auth-error output safely (for example from a logged-out profile, if available). Build fake-CLI fixtures for limit, timeout, invalid JSON and crash. Don't trigger real limits.
7. **Record:** for each provider, a capability record (plan §4.2 fields), the tested argument profile, fixture list, sentinel table, recommended mode (`AUTO_ALLOWED` / `MANUAL_ONLY` / `UNAVAILABLE`) and remaining risks. Ask the user to decide OD-1 where relevant.

## Report
List every command run with its result (*ran*), anything inferred (*read*), and what wasn't checked. Don't mark any provider `AUTO_ALLOWED` yourself; the user approves modes.
