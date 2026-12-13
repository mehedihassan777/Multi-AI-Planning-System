// P0.6 spike: process handling on this OS (no AI calls).
// Checks: paths with spaces/Unicode, args and stdin round trip, UTF-8, bounded output,
// timeout, process-tree kill, orphan reconciliation with identity check, CLI executable
// resolution. Disposable: deleted or archived at Gate G1. Writes only to a temp folder.
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';

const isWin = process.platform === 'win32';
const results = [];
const record = (name, ok, detail = '') => results.push({ name, ok, detail });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const root = mkdtempSync(join(tmpdir(), 'mai-proc-'));
const weirdDir = join(root, 'dir with spaces', 'ünïcödé 日本');
mkdirSync(weirdDir, { recursive: true });
const script = (name, body) => { const p = join(weirdDir, name); writeFileSync(p, body, 'utf8'); return p; };

const echo = script('echo child.mjs', `let s='';process.stdin.setEncoding('utf8');
process.stdin.on('data',d=>s+=d);process.stdin.on('end',()=>process.stdout.write(JSON.stringify({argv:process.argv.slice(2),stdin:s})));`);
const flood = script('flood.mjs', `const c='x'.repeat(65536);const w=()=>{while(process.stdout.write(c)){}process.stdout.once('drain',w)};w();`);
const tree = script('tree.mjs', `import { spawn } from 'node:child_process';
const depth = Number(process.argv[2] ?? 0);
if (depth < 2) spawn(process.execPath, [process.argv[1], String(depth + 1)], { stdio: ['ignore', 'inherit', 'inherit'] });
process.stdout.write(JSON.stringify({ depth, pid: process.pid }) + '\\n');
setInterval(() => {}, 1000);`);

// POSIX: own process group so the whole tree can be signalled; Windows: taskkill /T.
const start = (file, args = []) => spawn(process.execPath, [file, ...args], { shell: false, detached: !isWin, stdio: ['pipe', 'pipe', 'pipe'] });

const isAlive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
const startTimeOf = (pid) => {
  const r = isWin
    ? spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', `(Get-Process -Id ${Number(pid)}).StartTime.ToUniversalTime().ToString('o')`], { encoding: 'utf8' })
    : spawnSync('ps', ['-o', 'lstart=', '-p', String(pid)], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.trim() : null;
};
const killTree = async (pid) => {
  if (isWin) { spawnSync('taskkill', ['/PID', String(pid), '/T', '/F'], { encoding: 'utf8' }); return; }
  try { process.kill(-pid, 'SIGTERM'); } catch { /* group already gone */ }
  await sleep(1000);
  try { process.kill(-pid, 'SIGKILL'); } catch { /* group already gone */ }
};
const waitGone = async (pids, ms = 5000) => {
  const until = Date.now() + ms;
  while (Date.now() < until) { if (pids.every((p) => !isAlive(p))) return true; await sleep(100); }
  return false;
};
// Resolves with [{ depth, pid }] sorted by depth once `count` tree processes have reported.
const readTree = (child, count) => new Promise((resolve) => {
  const nodes = []; let buf = '';
  child.stdout.on('data', (d) => {
    buf += d; let i;
    while ((i = buf.indexOf('\n')) >= 0) { nodes.push(JSON.parse(buf.slice(0, i))); buf = buf.slice(i + 1); }
    if (nodes.length >= count) resolve(nodes.sort((a, b) => a.depth - b.depth));
  });
});
// argv[2] = 'attached' | 'detached': how the runner spawns the provider tree.
const runner = script('runner.mjs', `import { spawn } from 'node:child_process';
const detached = process.argv[2] === 'detached' || process.platform !== 'win32';
spawn(process.execPath, [${JSON.stringify(tree)}], { detached, stdio: ['ignore', 'inherit', 'inherit'] });
setInterval(() => {}, 1000);`);

// 1. Args + stdin with spaces, quotes, Unicode and shell metacharacters; script path has spaces/Unicode.
{
  const args = ['plain', 'with space', 'quote"inside', 'ünïcödé 日本 ✓', '& | > %PATH% $HOME `x`'];
  const stdin = 'prompt line 1\nünïcödé 日本 ✓ — emoji 🚀\n';
  const child = start(echo, args);
  let out = ''; child.stdout.setEncoding('utf8'); child.stdout.on('data', (d) => (out += d));
  child.stdin.end(stdin, 'utf8');
  await new Promise((r) => child.on('close', r));
  const got = JSON.parse(out);
  record('args + stdin round trip (spaces, quotes, Unicode, metacharacters)', JSON.stringify(got.argv) === JSON.stringify(args) && got.stdin === stdin);
}

// 2. Bounded output: stop reading at 1 MiB and kill.
{
  const limit = 1024 * 1024; let kept = 0; let truncated = false;
  const child = start(flood);
  child.stdout.on('data', (d) => { if (truncated) return; kept += d.length; if (kept > limit) { truncated = true; killTree(child.pid); } });
  const gone = await waitGone([child.pid]);
  record('bounded output: truncate at 1 MiB and kill', truncated && gone, `bytes seen before kill ≈ ${kept}`);
}

// 3. Timeout kills the whole tree (3 processes deep).
{
  const child = start(tree);
  const pids = (await readTree(child, 3)).map((n) => n.pid);
  await sleep(1000); // simulated timeout
  await killTree(child.pid);
  record('timeout: whole process tree killed', await waitGone(pids), `pids ${pids.join(', ')}`);
}

// 4a. What happens to an attached provider tree when the runner (stand-in for a crashed
//     MAI server) dies? Recorded as observed behaviour, not pass/fail.
{
  const run = start(runner, ['attached']);
  const pids = (await readTree(run, 3)).map((n) => n.pid);
  process.kill(run.pid, 'SIGKILL');
  const autoKilled = await waitGone(pids, 3000);
  results.push({ name: 'INFO attached tree after runner crash', ok: true, info: true, detail: autoKilled ? 'killed automatically by the OS' : 'survives as an orphan' });
  if (!autoKilled) for (const p of pids) await killTree(p);
}

// 4b. Orphan reconciliation for a tree that outlives the runner (detached): a restart finds it
//     from the saved record and checks identity before killing.
{
  const run = start(runner, ['detached']);
  const nodes = await readTree(run, 3);
  const pids = nodes.map((n) => n.pid);
  const saved = { pid: nodes[0].pid, startTime: startTimeOf(nodes[0].pid) };
  process.kill(run.pid, 'SIGKILL'); // crash the runner only
  await waitGone([run.pid]);
  await sleep(1000);
  const orphaned = pids.every(isAlive);
  const reconcile = async (rec) => {
    if (!isAlive(rec.pid)) return 'gone';
    if (!rec.startTime || startTimeOf(rec.pid) !== rec.startTime) return 'refused: identity mismatch';
    await killTree(rec.pid); return 'killed';
  };
  const wrongIdentity = await reconcile({ ...saved, startTime: 'reused-pid' });
  record('orphan tree survives runner crash', orphaned);
  record('reconcile refuses a PID whose start time differs', wrongIdentity.startsWith('refused') && isAlive(saved.pid));
  const outcome = await reconcile(saved);
  record('reconcile kills a verified orphan tree', outcome === 'killed' && (await waitGone(pids)), `outcome ${outcome}`);
}

// 5. Executable resolution: npm shims vs native binaries (only `--version`, no AI calls).
const which = (name) => {
  const r = isWin ? spawnSync('where', [name], { encoding: 'utf8' }) : spawnSync('sh', ['-c', `command -v ${name}`], { encoding: 'utf8' });
  return r.status === 0 ? r.stdout.split(/\r?\n/).filter(Boolean) : [];
};
const version = (exe) => { const r = spawnSync(exe, ['--version'], { encoding: 'utf8', shell: false }); return r.error ? `error ${r.error.code}` : r.stdout.trim(); };
if (isWin) {
  const cmdShim = which('codex.cmd')[0];
  if (cmdShim) {
    const r = spawnSync(cmdShim, ['--version'], { shell: false });
    record('Node refuses to spawn a .cmd shim with shell:false', r.error?.code === 'EINVAL', r.error?.code ?? 'spawned');
    const native = join(dirname(cmdShim), 'node_modules/@openai/codex/node_modules/@openai/codex-win32-x64/vendor/x86_64-pc-windows-msvc/bin/codex.exe');
    record('Codex native exe runs directly', /codex-cli/.test(version(native)), version(native));
  }
} else {
  const codex = which('codex')[0];
  if (codex) record('Codex resolves via realpath', /codex-cli/.test(version(realpathSync(codex))), realpathSync(codex));
}
const claudeExe = which(isWin ? 'claude.exe' : 'claude')[0];
if (claudeExe) record('Claude executable runs directly', /Claude Code/.test(version(claudeExe)), version(claudeExe));

rmSync(root, { recursive: true, force: true });
console.log(`node ${process.version} on ${process.platform}`);
for (const r of results) console.log(`${r.info ? 'INFO' : r.ok ? 'PASS' : 'FAIL'}  ${r.name.replace(/^INFO /, '')}${r.detail ? `  (${r.detail})` : ''}`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
