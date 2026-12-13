// P0.7 spike: draft error classifier + allow-listed child environment, exercised against
// fake-cli.mjs scenarios (no AI calls). Disposable: archived at Gate G1; the real classifier
// is built in M3.05/M3.06 from these results.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const FAKE = fileURLToPath(new URL('./fake-cli.mjs', import.meta.url));
const TIMEOUT_MS = 2000;
const OUTPUT_CAP = 256 * 1024;

// Only these variables reach a provider process. Paid-route variables are never on the list.
const ENV_ALLOW = process.platform === 'win32'
  ? ['SystemRoot', 'SystemDrive', 'windir', 'PATH', 'PATHEXT', 'TEMP', 'TMP', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'HOMEDRIVE', 'HOMEPATH', 'ComSpec']
  : ['PATH', 'HOME', 'TMPDIR', 'LANG', 'LC_ALL', 'USER', 'SHELL'];
const allowListedEnv = (extra) => ({ ...Object.fromEntries(ENV_ALLOW.filter((k) => k in process.env).map((k) => [k, process.env[k]])), ...extra });

// Draft rules. Order matters: auth before limit, because auth texts can mention "API key".
// Unknown failures stay PROCESS_FAILED: never guess LIMIT_REACHED (it changes user-facing advice).
const AUTH = [/not logged in/i, /please run .*login/i, /\blogin\b.*expired/i, /unauthori[sz]ed|\b401\b/i, /invalid api key/i];
const LIMIT = [/usage limit/i, /rate limit/i, /limit reached/i, /\b429\b/, /quota/i];
export function classify({ exitCode, timedOut, cancelled, truncated, stdout, stderr }) {
  if (cancelled) return 'CANCELLED';
  if (timedOut) return 'TIMEOUT';
  if (truncated) return 'PROCESS_FAILED';
  if (exitCode !== 0) {
    if (AUTH.some((r) => r.test(stderr))) return 'AUTH_REQUIRED';
    if (LIMIT.some((r) => r.test(stderr))) return 'LIMIT_REACHED';
    return 'PROCESS_FAILED';
  }
  const final = finalOutput(stdout);
  if (final === undefined) return 'SCHEMA_INVALID';
  return validFinal(final) ? 'OK' : 'SCHEMA_INVALID';
}
function finalOutput(stdout) {
  let final;
  for (const l of stdout.split(/\r?\n/).filter(Boolean)) {
    try { const e = JSON.parse(l); if (e.type === 'turn.completed') final = e.final; } catch { return undefined; }
  }
  return final;
}
const validFinal = (f) => typeof f === 'object' && f !== null && typeof f.summary === 'string';

function runFake(scenario, { env } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [FAKE], { shell: false, env: env ?? allowListedEnv({ FAKE_SCENARIO: scenario }) });
    let stdout = ''; let stderr = ''; let truncated = false; let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, TIMEOUT_MS);
    child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
    child.stdout.on('data', (d) => { if (stdout.length + d.length > OUTPUT_CAP) { truncated = true; child.kill('SIGKILL'); return; } stdout += d; });
    child.stderr.on('data', (d) => { stderr = (stderr + d).slice(-OUTPUT_CAP); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ exitCode: code, timedOut, truncated, cancelled: false, stdout, stderr }); });
    child.stdin.end('Reply with OK.');
  });
}

const cases = [
  ['success', 'OK'], ['invalid-json', 'SCHEMA_INVALID'], ['schema-mismatch', 'SCHEMA_INVALID'],
  ['crash', 'PROCESS_FAILED'], ['partial-then-crash', 'PROCESS_FAILED'], ['hang', 'TIMEOUT'],
  ['limit', 'LIMIT_REACHED'], ['rate-limit-429', 'LIMIT_REACHED'], ['auth-codex-real', 'AUTH_REQUIRED'],
  ['auth-claude-synthetic', 'AUTH_REQUIRED'], ['oversized', 'PROCESS_FAILED'], ['unknown-error', 'PROCESS_FAILED'],
];
const results = [];
for (const [scenario, expected] of cases) {
  const got = classify(await runFake(scenario));
  results.push({ ok: got === expected, name: `${scenario} → ${expected}`, detail: got === expected ? '' : `got ${got}` });
}

// Env scrubbing must be proven against a leak the probe can actually detect.
process.env.ANTHROPIC_API_KEY = 'placeholder-not-a-real-key';
const leakedWhenPassedThrough = finalOutput((await runFake('env-probe', { env: { ...process.env, FAKE_SCENARIO: 'env-probe' } })).stdout)?.leaked ?? [];
const leakedWithAllowList = finalOutput((await runFake('env-probe')).stdout)?.leaked ?? ['probe failed'];
delete process.env.ANTHROPIC_API_KEY;
results.push({ ok: leakedWhenPassedThrough.includes('ANTHROPIC_API_KEY'), name: 'probe detects a paid-route variable when env is passed through' });
results.push({ ok: leakedWithAllowList.length === 0, name: 'allow-listed env hides paid-route variables', detail: leakedWithAllowList.join(', ') });

console.log(`node ${process.version} on ${process.platform}`);
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? `  (${r.detail})` : ''}`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
