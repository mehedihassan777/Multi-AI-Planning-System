// P0.7 spike: fake provider CLI. Behaviour is chosen by FAKE_SCENARIO.
// Only the codex auth text is real (see fixtures/); every other message is SYNTHETIC because
// real limit/auth texts can't be captured safely. Disposable: archived at Gate G1.
import { readFileSync } from 'node:fs';

const scenario = process.env.FAKE_SCENARIO ?? 'success';
const realAuth = JSON.parse(readFileSync(new URL('./fixtures/codex-0.177.4-not-logged-in.json', import.meta.url), 'utf8'));
const line = (o) => process.stdout.write(JSON.stringify(o) + '\n');
const fail = (msg, code = 1) => { process.stderr.write(msg); process.exit(code); };
const PAID_VARS = ['ANTHROPIC_API_KEY', 'OPENAI_API_KEY', 'CODEX_API_KEY', 'CLAUDE_CODE_OAUTH_TOKEN', 'ANTHROPIC_AUTH_TOKEN'];

let stdin = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => (stdin += d));
process.stdin.on('end', run);

function run() {
  switch (scenario) {
    case 'success':
      line({ type: 'thread.started', thread_id: 'fake-1' });
      line({ type: 'turn.completed', final: { summary: 'ok', findings: [] } });
      return;
    case 'invalid-json':
      process.stdout.write('{"type":"turn.completed","final":{"summary": "unterminated\n');
      return;
    case 'schema-mismatch':
      line({ type: 'turn.completed', final: { summary: 42 } });
      return;
    case 'crash':
      return fail('panic: synthetic crash in fake CLI\n', 3);
    case 'partial-then-crash':
      line({ type: 'thread.started', thread_id: 'fake-2' });
      return fail('connection reset (synthetic)\n', 2);
    case 'hang':
      setInterval(() => {}, 1000);
      return;
    case 'limit':
      return fail("SYNTHETIC: You've hit your usage limit. Try again later.\n");
    case 'rate-limit-429':
      return fail('SYNTHETIC: stream error: 429 Too Many Requests\n');
    case 'auth-codex-real':
      return fail(realAuth.cases[0].stderr);
    case 'auth-claude-synthetic':
      return fail('SYNTHETIC: Invalid API key · Please run /login\n');
    case 'oversized':
      process.stdout.write('x'.repeat(2 * 1024 * 1024));
      return;
    case 'env-probe':
      // Reports whether any paid-route variable reached the child (it must not).
      line({ type: 'turn.completed', final: { summary: 'env', leaked: PAID_VARS.filter((v) => v in process.env) } });
      return;
    case 'unknown-error':
      return fail('something unexpected happened (synthetic)\n', 1);
    default:
      return fail(`unknown FAKE_SCENARIO ${scenario}\n`, 64);
  }
}
