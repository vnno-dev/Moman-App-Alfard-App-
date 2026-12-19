import { and, asc, eq, isNull, or } from 'drizzle-orm';
import { db } from '../config/db.js';
import { categories } from '../db/schema.js';
import { AppError } from '../middleware/errorHandler.js';

export const categoryService = {
  /**
   * Ambil kategori bawaan (user_id IS NULL) + kategori milik user.
   */
  async listCategories(userId, { includeArchived = false, type } = {}) {
    const conditions = [or(isNull(categories.userId), eq(categories.userId, userId))];

    if (!includeArchived) {
      conditions.push(eq(categories.isArchived, false));
    }

    if (type && ['expense', 'income'].includes(type)) {
      conditions.push(or(eq(categories.type, type), eq(categories.type, 'both')));
    }

    return db
      .select()
      .from(categories)
      .where(and(...conditions))
      .orderBy(asc(categories.isDefault), asc(categories.createdAt), asc(categories.name));
  },

  /**
   * Pastikan kategori tersedia untuk user (bawaan atau milik user).
   */
  async findAccessibleCategory(userId, categoryId) {
    const [cat] = await db
      .select()
      .from(categories)
      .where(
        and(
          eq(categories.id, categoryId),
          or(isNull(categories.userId), eq(categories.userId, userId))
        )
      )
      .limit(1);

    return cat || null;
  },

  /**
   * Buat kategori kustom milik user.
   */
  async createCategory(userId, payload) {
    const values = {
      userId,
      name: payload.name.trim(),
      type: payload.type,
      icon: payload.icon,
      color: payload.color,
      isDefault: false,
      isArchived: false,
    };

    if (payload.id) {
      values.id = payload.id;
    }

    const [created] = await db.insert(categories).values(values).returning();
    return created;
  },

  /**
   * Ubah atau arsipkan kategori kustom milik user.
   */
  async updateCategory(userId, categoryId, payload) {
    const [existing] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);

    if (!existing) {
      throw new AppError(404, 'CATEGORY_NOT_FOUND', 'Kategori tidak ditemukan.');
    }

    if (existing.isDefault || existing.userId !== userId) {
      throw new AppError(
        403,
        'FORBIDDEN_CATEGORY',
        'Kategori bawaan sistem tidak dapat diubah.'
      );
    }

    const updates = {};
    if (payload.name !== undefined) updates.name = payload.name.trim();
    if (payload.type !== undefined) updates.type = payload.type;
    if (payload.icon !== undefined) updates.icon = payload.icon;
    if (payload.color !== undefined) updates.color = payload.color;
    if (payload.isArchived !== undefined) updates.isArchived = payload.isArchived;

    const [updated] = await db
      .update(categories)
      .set(updates)
      .where(and(eq(categories.id, categoryId), eq(categories.userId, userId)))
      .returning();

    return updated;
  },
};
