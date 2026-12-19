import { sql } from 'drizzle-orm';
import { db, pool } from '../config/db.js';
import { categories } from './schema.js';
import { DEFAULT_CATEGORIES } from './defaultCategories.js';

/**
 * Menanamkan kategori bawaan sistem (user_id = NULL, is_default = TRUE) secara idempotent.
 */
export async function seedDefaultCategories() {
  for (const cat of DEFAULT_CATEGORIES) {
    await db
      .insert(categories)
      .values({
        id: cat.id,
        userId: null,
        name: cat.name,
        type: cat.type,
        icon: cat.icon,
        color: cat.color,
        isDefault: true,
        isArchived: false,
      })
      .onConflictDoUpdate({
        target: categories.id,
        set: {
          name: sql`excluded.name`,
          type: sql`excluded.type`,
          icon: sql`excluded.icon`,
          color: sql`excluded.color`,
          isDefault: true,
        },
      });
  }
}

// Jalankan langsung bila dipanggil via `node src/db/seed.js`
const isDirectExecution =
  process.argv[1] && process.argv[1].endsWith('seed.js');

if (isDirectExecution) {
  seedDefaultCategories()
    .then(async () => {
      console.log(`✅ Seed kategori bawaan selesai (${DEFAULT_CATEGORIES.length} kategori).`);
      await pool.end();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('❌ Gagal menjalankan seed kategori:', error);
      await pool.end();
      process.exit(1);
    });
}
