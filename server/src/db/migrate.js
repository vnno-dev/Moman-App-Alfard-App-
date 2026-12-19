import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool } from '../config/db.js';
import { seedDefaultCategories } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const migrationsDir = path.join(__dirname, 'migrations');

/**
 * Menjalankan file migrasi SQL secara berurutan dan aman (idempotent)
 * serta mencatat versi yang sudah dijalankan pada tabel schema_migrations.
 */
export async function runMigrations() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    const files = (await fs.readdir(migrationsDir))
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const existing = await client.query(
        'SELECT filename FROM schema_migrations WHERE filename = $1',
        [file]
      );
      if (existing.rowCount > 0) {
        continue;
      }

      const sql = await fs.readFile(path.join(migrationsDir, file), 'utf-8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1)',
          [file]
        );
        await client.query('COMMIT');
        console.log(`✅ Migrasi diterapkan: ${file}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }
  } finally {
    client.release();
  }
}

const isDirectExecution =
  process.argv[1] && process.argv[1].endsWith('migrate.js');

if (isDirectExecution) {
  runMigrations()
    .then(() => seedDefaultCategories())
    .then(async () => {
      console.log('✅ Migrasi database dan seed kategori bawaan berhasil.');
      await pool.end();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('❌ Migrasi database gagal:', error);
      await pool.end();
      process.exit(1);
    });
}
