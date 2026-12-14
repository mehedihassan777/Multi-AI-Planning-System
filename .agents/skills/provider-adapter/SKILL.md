---
name: provider-adapter
description: Rules and checklist for changing MAI's provider layer (packages/providers - Codex CLI, Claude CLI, manual adapters, process runner, policy gate) or anything that builds CLI arguments or spawns a provider. Use before editing adapter, policy-gate, process-runner or registry code, or when adding a new AI provider.
---

# Working on the provider layer

The provider layer is where MAI meets paid services and the user's credentials. Mistakes here can cost money or break provider terms, so these invariants are non-negotiable.

## Invariants (each must have a test)
1. **Subscription-only (plan §4.2 item 2, AT16).** If `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `CODEX_API_KEY` or any other billing-route variable is present in MAI's own environment, even with an empty value, **block automatic dispatch before launch**. Stripping it and continuing is not enough. Check names only (case-insensitive on Windows); report the blocking names, never read or log values. Independently, build the child environment from an allow-list and block if it still contains a billing-route variable. Tests cover both checks with fake environments, including an empty value and a Windows case variant.
2. **Forbidden flags never appear.** Plan §4.4 lists them (`--bare`, `bypassPermissions`, `acceptEdits`, `auto`, `--dangerously-*`, `--approve-for-me`, write sandboxes, `--cloud`, `--remote`, `--trust`, `--add-dir`). Arg-builder tests assert their absence for every profile.
3. **Read-only planning.** Claude: `--permission-mode plan` (or the Phase 0 fallback), read-only `--allowedTools`, `--disallowedTools` for Bash, Edit, Write and Web tools, suppressed setting sources, `--strict-mcp-config`. Codex: `--sandbox read-only`, `--ignore-user-config`, `--ignore-rules`.
4. **No credential access.** Adapters never open token stores or provider config files. Auth status comes only from `codex login status` / `claude auth status` output.
5. **Gateway only.** Only the policy gate may approve a dispatch. Adapters don't decide policy and don't change workflow state.
6. **Safe spawning on every OS.** All OS differences go through the `platform` module (plan D18, §4.6). Executable resolved once from an approved path: the native binary, else the verified JS entry point run by the trusted `node`. Never trust a Windows `.cmd`/`.ps1` shim or a POSIX shebang script blindly. `spawn` with an argument array and `shell: false`; prompt on stdin; per-invocation temp files; bounded output. Cancel the whole tree after an identity check: Windows job object or `taskkill /T`, POSIX process group (`SIGTERM` then `SIGKILL`). Runner tests must pass on Windows, macOS and Linux (CI).
7. **Honest provenance.** `RunResult.providerId` comes from the adapter, never from model text. Manual results are marked `transport: MANUAL` with the user's attestation.
8. **Classified errors, no blind retries.** `LIMIT_REACHED`, `AUTH_*`, `BILLING_UNKNOWN` and `UNSAFE_CONFIG` are never retried automatically.

## Version discipline
- Each adapter has a tested profile: CLI version + OS → exact argument set → recorded fixtures.
- An untested CLI version, or an OS without a passed capability check, blocks automatic mode until `cli-capability-check` re-verifies it and the user approves.
- Flags must be checked against the installed CLI's `--help`, never assumed from memory or old docs.

## Tests
- Parsers run against **recorded, redacted fixtures** in `packages/server/test/fixtures/` (or the provider package's fixtures).
- Integration tests use `fake-cli.mjs` scripts, never the real CLIs.
- Live tests only with `MAI_LIVE=1`, when the user asks, on a synthetic repo.

## Adding a new provider
1. Write an ADR: the official integration path, terms review, billing controls, isolation level.
2. Run `cli-capability-check` for it.
3. Implement the adapter + fixtures + contract tests and register it. `packages/core` must not change.
4. Default its mode to `MANUAL_ONLY` until the user approves `AUTO_ALLOWED`.
