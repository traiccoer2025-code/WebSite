// Applies each file in database/migration once, in name order.
import { readdir, readFile } from 'node:fs/promises';
import pool from '../src/db.js';

const folder = new URL('../../database/migration/', import.meta.url);
const client = await pool.connect();
try {
  await client.query('CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())');
  const done = new Set((await client.query('SELECT name FROM schema_migrations')).rows.map(r => r.name));
  for (const name of (await readdir(folder)).filter(f => f.endsWith('.sql')).sort()) {
    if (done.has(name)) continue;
    await client.query('BEGIN');
    await client.query(await readFile(new URL(name, folder), 'utf8'));
    await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
    await client.query('COMMIT');
    console.log('Applied', name);
  }
  console.log('Database is up to date');
} catch (e) {
  await client.query('ROLLBACK').catch(() => {});
  console.error('Migration failed:', e.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
