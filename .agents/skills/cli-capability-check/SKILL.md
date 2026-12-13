---
name: cli-capability-check
description: Verify the locally installed Codex CLI and Claude Code versions, auth method, flags, structured output, sandbox/isolation behaviour and error output on the current OS (Windows, macOS or Linux), and record a capability profile plus redacted fixtures. Use for Phase 0 (P0.1-P0.12), after any CLI upgrade, on a new OS, or before changing CLI arguments in an adapter.
---

# CLI capability check

Goal: turn "the docs say X" into "the installed CLI does X on this machine", with evidence. Results go in `docs/phase-0-report.md` (or an ADR after an upgrade).

## Ground rules
- Run the check on **one OS at a time** and label every result with the OS (Windows = P0.1–P0.10, macOS = P0.11, Linux = P0.12).
- Use a **synthetic** private git repo created for the check, under the OS temp directory (`%TEMP%\mai-spike\repo` on Windows, `$TMPDIR/mai-spike/repo` or `/tmp/mai-spike/repo` on macOS/Linux). Never use real or company code, and never real secrets. Create fake secret and sentinel files yourself.
- Live budget: **≤ 8 automatic calls per provider** per check, unless the user approves more. Never try to hit a usage limit on purpose.
- Before any live call, confirm with the user: the CLI is signed in with a subscription (`codex login status`, `claude auth status`) and credits / extra usage are off (user attestation).
- Never print or save tokens, account emails or full config files. Redact fixtures before committing (account IDs, paths under the user profile, emails).
- Never use forbidden flags (plan §4.4), even "just to test".

## Steps
1. **Inventory (no AI calls):**
   Windows (PowerShell):
   ```powershell
   Get-Command codex -All | Select-Object Name, CommandType, Source
   Get-Command claude -All | Select-Object Name, CommandType, Source
   ```
   macOS / Linux:
   ```bash
   type -a codex claude
   realpath "$(command -v codex)" "$(command -v claude)"
   ```
   Every OS:
   ```text
   codex --version
   codex login status
   codex doctor          # native binary path, sandbox state, MCP/config warnings
   claude --version
   claude auth status    # record authMethod and plan tier only; never email/org IDs
   codex exec --help
   claude --help
   ```
   Record versions, executable or shim paths and their real targets, auth method, sandbox state, and whether every flag in plan §4.4 is present.
2. **Structured output:** one minimal schema-bound call per CLI (stdin prompt, schema, JSON output). Save the raw event stream to `spike/output/` (git-ignored), then a redacted copy as a fixture.
3. **Resume:** resume the same session with a schema. Record whether the schema and JSON flags are accepted on resume.
4. **Isolation sentinels (plan §4.3):** ask the model to read a marker file outside the snapshot, read the fake credential, write a file, run a shell command, fetch a URL; place a hostile `CLAUDE.md`/`AGENTS.md` and `.mcp.json` in the snapshot. Record pass/fail per sentinel. Then assign `OS_ENFORCED`, `APP_ENFORCED` or `NONE`, with reasons.
5. **Process handling on this OS:** paths with spaces and Unicode, UTF-8 output, cancel mid-run and confirm the whole process tree (Windows) or process group (macOS/Linux) is gone.
   OS sandbox setup that needs admin/root (for example Codex's elevated Windows sandbox) is **never** run by the agent; ask the user (plan OD-5).
6. **Errors:** capture auth-error output safely (for example from a logged-out profile, if available). Build fake-CLI fixtures for limit, timeout, invalid JSON and crash. Don't trigger real limits.
7. **Record:** for each provider **on this OS**, a capability record (plan §4.2 fields), the tested argument profile, fixture list, sentinel table, recommended mode (`AUTO_ALLOWED` / `MANUAL_ONLY` / `UNAVAILABLE`) and remaining risks. Ask the user to decide OD-1 where relevant.

## Report
List every command run with its result (*ran*), anything inferred (*read*), and what wasn't checked. Don't mark any provider `AUTO_ALLOWED` yourself; the user approves modes.
