// P0.8 spike: is node:sqlite usable for MAI (transactions, binding, FKs, WAL, backup)?
// Disposable: deleted or archived at Gate G1. Writes only to a temp folder.
import { DatabaseSync, backup } from 'node:sqlite';
import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const results = [];
const check = (name, fn) => {
  try {
    const detail = fn();
    results.push({ name, ok: true, detail: detail ?? '' });
  } catch (error) {
    results.push({ name, ok: false, detail: String(error?.message ?? error) });
  }
};

const dir = mkdtempSync(join(tmpdir(), 'mai-sqlite-'));
const dbPath = join(dir, 'mai.db');
const db = new DatabaseSync(dbPath);

check('WAL journal mode', () => db.prepare('PRAGMA journal_mode = WAL').get().journal_mode);
check('foreign keys enforced', () => {
  db.exec('PRAGMA foreign_keys = ON');
  db.exec('CREATE TABLE p (id TEXT PRIMARY KEY); CREATE TABLE c (id TEXT PRIMARY KEY, p_id TEXT NOT NULL REFERENCES p(id))');
  try {
    db.prepare('INSERT INTO c (id, p_id) VALUES (?, ?)').run('c1', 'missing');
  } catch {
    return 'violation rejected';
  }
  throw new Error('FK violation was accepted');
});
check('named parameter binding', () => {
  db.prepare('INSERT INTO p (id) VALUES (:id)').run({ id: 'p1' });
  return db.prepare('SELECT id FROM p WHERE id = :id').get({ id: 'p1' }).id;
});
check('transaction rollback', () => {
  db.exec('BEGIN');
  db.prepare('INSERT INTO p (id) VALUES (?)').run('p2');
  db.exec('ROLLBACK');
  const row = db.prepare('SELECT COUNT(*) AS n FROM p WHERE id = ?').get('p2');
  if (row.n !== 0) throw new Error('rollback did not undo insert');
  return 'rolled back';
});
check('JSON functions', () => db.prepare("SELECT json_extract('{\"a\":{\"b\":2}}', '$.a.b') AS v").get().v);

const backupPath = join(dir, 'backup.db');
let backupResult = { name: 'online backup', ok: false, detail: 'not run' };
try {
  const pages = await backup(db, backupPath);
  const copy = new DatabaseSync(backupPath, { readOnly: true });
  const n = copy.prepare('SELECT COUNT(*) AS n FROM p').get().n;
  copy.close();
  backupResult = { name: 'online backup', ok: existsSync(backupPath) && n === 1, detail: `pages=${pages}, rows=${n}` };
} catch (error) {
  backupResult.detail = String(error?.message ?? error);
}
results.push(backupResult);

db.close();
rmSync(dir, { recursive: true, force: true });

console.log(`node ${process.version}`);
for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}  ${r.detail}`);
process.exitCode = results.every((r) => r.ok) ? 0 : 1;
