# Phase 0 Report: Feasibility Checks

| Field | Value |
|---|---|
| Status | **In progress.** Windows inventory, P0.6, P0.7 and P0.9 done (in review); no live AI calls made yet. |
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

## 5. P0.6: process handling (Windows)

**Ran:** `node spike/process-check.mjs` twice → 9 PASS + 1 INFO, exit 0; no leftover `node` processes. No AI calls (the real CLIs were run only with `--version`).

| Check | Result |
|---|---|
| Args + stdin with spaces, quotes, Unicode (`ünïcödé 日本 ✓ 🚀`) and shell metacharacters (`& \| > %PATH% $HOME`); script in a folder with spaces and Unicode | PASS: exact round trip with `shell: false` |
| Bounded output: stop at 1 MiB and kill | PASS: about 1.06 MiB arrived before the kill took effect |
| Timeout kills a 3-level process tree (`taskkill /T /F`) | PASS: all 3 PIDs gone |
| Attached tree when its Node parent crashes | **INFO: killed automatically by Windows** |
| Detached tree survives the parent's crash | PASS (an orphan exists to reconcile) |
| Reconcile refuses a PID whose start time doesn't match (PID reuse) | PASS |
| Reconcile kills a verified orphan tree | PASS |
| Spawning the npm `codex.cmd` shim with `shell: false` | PASS: Node refuses (`EINVAL`) |
| Native `codex.exe --version` / `claude.exe --version` run directly | PASS: `codex-cli 0.177.4` / `2.1.334 (Claude Code)` |

**Design consequences (to fold into plan §4.6 at P0.10)**
1. **Never spawn npm `.cmd` shims.** Node blocks it without a shell, and a shell is forbidden. MAI must resolve the native binary (as found in P0.1) or run the JS entry point with the trusted `node`.
2. **On Windows, spawn providers attached, not detached.** *Read:* Node (libuv) puts attached children in a job object that Windows kills when the parent dies, so a crashed MAI server cleans up its provider processes for free. Reconciliation is still needed on macOS/Linux, and for any process a CLI starts outside the job (**not checked** for `codex.exe`/`claude.exe` sub-processes).
3. **The output cap must discard anything beyond the limit itself.** The kill arrives one or more 64 KiB chunks late.
4. **Process identity = PID + start time.** Reading the start time via PowerShell works but takes about 1 s per call. That's fine at restart; the real runner should record the start time once at spawn.

## 6. P0.7: error classification

**Ran:** logged-out `codex.exe exec …` (plain and `--json`) via Node spawn. Codex is logged out, so no model call was possible.

| Mode | Exit | stdout | stderr |
|---|---|---|---|
| plain | 1 | empty | `Error: Not logged in. Run \`codex login\` or set CODEX_API_KEY.` |
| `--json` | 1 | empty (no JSONL error event) | same |

Saved as the real fixture `spike/fixtures/codex-0.177.4-not-logged-in.json`.

**Ran:** `node spike/error-check.mjs` → 14/14 PASS, using `spike/fake-cli.mjs` with these scenarios: success, invalid JSON, schema mismatch, crash, partial-then-crash, hang (timeout), usage limit, 429, real Codex auth text, synthetic Claude auth text, oversized output, unknown error, and an environment probe.

**Design consequences**
1. **Read stderr and the exit code even in `--json` mode.** Codex reports auth failure only as plain stderr.
2. **Never pass on the CLI's advice.** Codex says "or set CODEX_API_KEY". MAI must show its own message ("run `codex login` and choose Sign in with ChatGPT") and never suggest an API key.
3. **Check auth patterns before limit patterns,** because auth messages can mention API keys. Unknown failures stay `PROCESS_FAILED`; never guess `LIMIT_REACHED`.
4. **The environment allow-list works,** and the test proves the probe would catch a leak: a placeholder `ANTHROPIC_API_KEY` in MAI's environment never reached the child.
5. **Every limit text and the Claude auth text are SYNTHETIC.** Real texts can't be captured safely. MAI should log unclassified stderr (redacted) so real fixtures can be added when they happen naturally.

## 7. P0.9: manual bundle round trip

**Ran:** `node spike/manual-bundle-check.mjs` → 11/11 PASS. Example output: `spike/fixtures/manual-bundle-example.md`.

**Format:** one Markdown file that can be pasted into a web AI, with the bundle ID, context hash, an "untrusted data" instruction, the task, the response JSON schema, and each **approved** file with line numbers and SHA-256. A web AI's answer usually comes back wrapped in a ```json fence; the importer extracts it.

| Check | Result |
|---|---|
| Fenced JSON accepted | PASS |
| Evidence statuses: verified / quote mismatch / path not in bundle | PASS |
| Provenance recorded: `MANUAL`, claimed provider, user attestation, bundle, context and response hashes | PASS |
| Rejected: malformed JSON, missing field, wrong bundle ID, missing attestation, oversized | PASS |
| Unapproved `.env` content never appears in the bundle | PASS |
| No absolute local paths in the bundle | PASS |

**Not checked:** an actual paste into the ChatGPT or Claude web UI (needs you; that would be a manual AI use), paste-size limits of the web UIs, images in bundles, and excerpt selection for large repos. The validator here is hand-written; the real one uses Zod (OD-4).

## 8. Remaining Phase 0 work

| Task | Status / blocked by |
|---|---|
| P0.1 | Blocked: `codex login`, OD-2 billing attestation |
| P0.2 Codex headless | Blocked: `codex login`, OD-2 |
| P0.3 Claude headless | Blocked: OD-2 (Claude is signed in) |
| P0.4 Isolation sentinels | Blocked: P0.2/P0.3; OD-5 for Codex |
| P0.5 Resume | Blocked: P0.2/P0.3 |
| P0.6 Process handling | **In review** (§5) |
| P0.7 Error fixtures | **In review** (§6) |
| P0.8 Toolchain | Blocked: OD-4 (`node:sqlite` done) |
| P0.9 Manual bundle | **In review** (§7) |
| P0.10 Report + ADRs | After all of the above |
| P0.11 / P0.12 | OD-6 (macOS / Linux machines) |
