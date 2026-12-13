# Phase 0 Report: Feasibility Checks

| Field | Value |
|---|---|
| Status | **In progress.** Windows inventory done; no live AI calls made yet. |
| Last updated | 2026-12-13 |
| Plan | [`plan.md`](plan.md) v2.1, §11 |
| OSes covered | Windows 11 (development machine). macOS (P0.11) and Linux (P0.12): not started (OD-6). |
| Live AI calls used | Claude 0 / 8 · Codex 0 / 8 |

Evidence labels: **ran** = command executed, with its result · **read** = inferred from output or docs · **not checked**.
Personal data (account email, org IDs, user-profile paths) is redacted. `~` = user profile, `%APPDATA%` = roaming app data.

## 1. Summary so far

| Provider | OS | Installed | Signed in | Isolation level | Proposed mode |
|---|---|---|---|---|---|
| Claude Code 2.1.334 | Windows | ✓ native `~/.local/bin/claude.exe` | ✓ claude.ai subscription, **Pro** | not checked (P0.4) | pending |
| Codex CLI 0.177.4 | Windows | ✓ npm package with native `codex.exe` | ✗ **not logged in** | not checked; elevated sandbox provisioning incomplete (OD-5) | pending |
| both | macOS / Linux | not checked | not checked | not checked | `MANUAL_ONLY` until P0.11 / P0.12 |

## 2. P0.1: inventory (Windows)

**Ran** (2026-12-13, no AI calls):

| Check | Result |
|---|---|
| `Get-Command claude -All` | One entry: `~/.local/bin/claude.exe` (native executable, no shim) |
| `Get-Command codex -All` | npm shims `codex.ps1`, `codex.cmd`, `codex` in `%APPDATA%/npm` |
| `codex.cmd` content | Runs `node "%dp0%/node_modules/@openai/codex/bin/codex.js"` |
| `codex doctor`: runtime | Native binary at `%APPDATA%/npm/node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe`; install "consistent" |
| `claude --version` / `codex --version` | `2.1.334 (Claude Code)` / `codex-cli 0.177.4` |
| `claude auth status` | `loggedIn: true`, `authMethod: claude.ai`, `apiProvider: firstParty`, `subscriptionType: pro` (email and org redacted) |
| `codex login status` | `Not logged in` (exit 1); `codex doctor` agrees: "no Codex credentials were found" |
| Paid-route environment variables (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `CODEX_API_KEY`, `CLAUDE_CODE_OAUTH_TOKEN`, `ANTHROPIC_AUTH_TOKEN`, `CLAUDE_CODE_USE_BEDROCK`, `CLAUDE_CODE_USE_VERTEX`) | None set |
| Billing attestation (OD-2) | **Not given yet** (user) |

**Findings**
1. **Claude is on the Pro plan** (confirms assumption A1). Pro limits are the tightest, and this Claude Code session shares them. Default caps stay as planned (Quick 4, Collaborative 12); Deep mode is impractical on Pro.
2. `claude auth status` reports a `loginExpiresAt` in the past while also reporting `loggedIn: true`. **Read:** the stored login is probably refreshed on use. The adapter must not rely on `loginExpiresAt`, only on `loggedIn` + `authMethod`.
3. **Codex can be launched without the npm shim.** `codex doctor` reports the native `codex.exe`, so MAI can resolve and run it directly (plan §4.6) instead of going through `.cmd`/`.ps1`.
4. Codex reports existing **user MCP configuration with issues** and a set of user config. This confirms MAI must run Codex with `--ignore-user-config` (and `--ignore-rules`).

## 3. Codex Windows sandbox (input to P0.4, OD-5)

**Ran:** `codex doctor`, `codex sandbox --help` (no AI calls; the sandbox itself wasn't run).

| Item | Reported |
|---|---|
| Sandbox backend | `elevated` (Windows restricted token) |
| Filesystem sandbox | `restricted` |
| Network sandbox | `restricted` |
| Denied-read rules | Supported (`denied-read rules 0`, `denied-read glob rules 0` configured) |
| Provisioning | **`incomplete`**: fix is `codex sandbox setup --elevated --user <end-user> --codex-home <home>` from an **elevated** shell |
| `codex sandbox uninstall` | "Remove the legacy Windows sandbox's machine-wide accounts and network rules" |

**Read:** Codex has an OS-level sandbox on Windows, and it can deny reads by glob. That's what `OS_ENFORCED` needs, but only after a one-time **admin** setup that creates machine-wide accounts and network rules. That's a system security change, so the agent won't do it. It's **OD-5** for the user. Without it, Codex on Windows is expected to reach at most `APP_ENFORCED`. P0.4 will measure this.

## 4. P0.8: toolchain (partial)

**Ran:** `node spike/sqlite-check.mjs` on Node v26.7.0 → exit 0, no experimental warning:

| Check | Result |
|---|---|
| WAL journal mode | PASS (`wal`) |
| Foreign keys enforced | PASS (violation rejected) |
| Named parameter binding | PASS |
| Transaction rollback | PASS |
| JSON functions | PASS |
| Online backup (`node:sqlite` `backup()`) | PASS (5 pages, row count matches) |

**Conclusion:** `node:sqlite` meets D03 on Windows, so no `better-sqlite3`/Kysely fallback is needed. macOS/Linux: covered by CI once M1.07 exists (**not checked** yet).

**Not checked:** Angular / TypeScript / Fastify compatibility with Node 26. This needs the packages installed, which waits on OD-4 (dependency approval).

## 5. Remaining Phase 0 work

| Task | Blocked by | Notes |
|---|---|---|
| P0.1 | OD-2 billing attestation | Everything else done for Windows |
| P0.2 Codex headless | `codex login` (user); OD-2 | Live calls |
| P0.3 Claude headless | OD-2 | Live calls; Claude is signed in |
| P0.4 Isolation sentinels | P0.2/P0.3; OD-5 for Codex | Live calls |
| P0.5 Resume | P0.2/P0.3 | Live calls |
| P0.6 Process handling | — | Can be done without AI calls (fake child processes) |
| P0.7 Error fixtures | — | Mostly fake-CLI fixtures; auth-error text for Codex can be captured now while it's logged out |
| P0.8 Toolchain | OD-4 | `node:sqlite` done |
| P0.9 Manual bundle | — | No AI calls needed |
| P0.10 Report + ADRs | all above | This file |
| P0.11 / P0.12 | OD-6 | macOS / Linux machines |
