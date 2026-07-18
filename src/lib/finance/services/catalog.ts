import { randomUUID } from "node:crypto";
import { eq, and } from "drizzle-orm";
import { getDb } from "../auth/backend/db/client";
import {
  catalogCategories,
  catalogSubcategories,
  type CatalogCategory,
  type CatalogSubcategory,
} from "../auth/backend/db/schema";
import { logFinanceEvent, logFinanceError } from "./lib/log";

export type CloneMasterCatalogResult = {
  categories: number;
  subcategories: number;
  skipped: boolean;
};

export async function cloneMasterCatalogForUser(
  userId: string,
): Promise<CloneMasterCatalogResult> {
  const db = getDb();

  const existing = await db
    .select({ id: catalogCategories.id })
    .from(catalogCategories)
    .where(
      and(
        eq(catalogCategories.userId, userId),
        eq(catalogCategories.isMaster, false),
      ),
    )
    .limit(1);

  if (existing.length > 0) {
    return { categories: 0, subcategories: 0, skipped: true };
  }

  const masters = await db
    .select()
    .from(catalogCategories)
    .where(eq(catalogCategories.isMaster, true));

  const now = new Date();
  let categoryCount = 0;
  let subcategoryCount = 0;

  for (const master of masters) {
    const newCategoryId = randomUUID();
    await db.insert(catalogCategories).values({
      id: newCategoryId,
      userId,
      kind: master.kind,
      name: master.name,
      icon: master.icon,
      color: master.color,
      position: master.position,
      isMaster: false,
      createdAt: now,
      updatedAt: now,
    });
    categoryCount += 1;

    const subs = await db
      .select()
      .from(catalogSubcategories)
      .where(eq(catalogSubcategories.categoryId, master.id));

    for (const sub of subs) {
      await db.insert(catalogSubcategories).values({
        id: randomUUID(),
        categoryId: newCategoryId,
        name: sub.name,
        position: sub.position,
        createdAt: now,
        updatedAt: now,
      });
      subcategoryCount += 1;
    }
  }

  return { categories: categoryCount, subcategories: subcategoryCount, skipped: false };
}

export async function ensureUserCatalog(
  userId: string,
): Promise<CloneMasterCatalogResult> {
  try {
    const result = await cloneMasterCatalogForUser(userId);
    if (!result.skipped) {
      logFinanceEvent("finance.catalog.cloned", {
        userId,
        categories: result.categories,
        subcategories: result.subcategories,
      });
    }
    return result;
  } catch (err) {
    logFinanceError("finance.catalog.clone.error", err, { userId });
    return { categories: 0, subcategories: 0, skipped: true };
  }
}

export type ApplyCatalogResult = {
  categoriesCreated: number;
  categoriesUpdated: number;
  categoriesDeleted: number;
  subcategoriesCreated: number;
  subcategoriesUpdated: number;
  subcategoriesDeleted: number;
};

export async function applyCatalogCustomizations(
  userId: string,
  draft: import("./domain/wizard").CatalogDraft,
): Promise<ApplyCatalogResult> {
  const db = getDb();
  const result: ApplyCatalogResult = {
    categoriesCreated: 0,
    categoriesUpdated: 0,
    categoriesDeleted: 0,
    subcategoriesCreated: 0,
    subcategoriesUpdated: 0,
    subcategoriesDeleted: 0,
  };

  for (const change of draft.customizations) {
    if (change.action === "create" && change.name) {
      await db.insert(catalogCategories).values({
        id: randomUUID(),
        userId,
        kind: change.kind ?? "expense",
        name: change.name,
        icon: null,
        color: null,
        position: 0,
        isMaster: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      result.categoriesCreated += 1;
    } else if (change.action === "update" && change.name) {
      await db
        .update(catalogCategories)
        .set({ name: change.name, updatedAt: new Date() })
        .where(
          and(
            eq(catalogCategories.id, change.categoryId),
            eq(catalogCategories.userId, userId),
          ),
        );
      result.categoriesUpdated += 1;
    } else if (change.action === "delete") {
      const deleted = await db
        .delete(catalogCategories)
        .where(
          and(
            eq(catalogCategories.id, change.categoryId),
            eq(catalogCategories.userId, userId),
            eq(catalogCategories.isMaster, false),
          ),
        )
        .returning({ id: catalogCategories.id });
      if (deleted.length > 0) result.categoriesDeleted += 1;
    }
  }

  for (const change of draft.subcategoryChanges) {
    if (change.action === "create" && change.name) {
      const canCreate = await userOwnsCategory(userId, change.categoryId);
      if (!canCreate) continue;
      await db.insert(catalogSubcategories).values({
        id: randomUUID(),
        categoryId: change.categoryId,
        name: change.name,
        position: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      result.subcategoriesCreated += 1;
    } else if (change.action === "update" && change.name) {
      const canUpdate = await userOwnsSubcategory(userId, change.id);
      if (!canUpdate) continue;
      await db
        .update(catalogSubcategories)
        .set({ name: change.name, updatedAt: new Date() })
        .where(eq(catalogSubcategories.id, change.id));
      result.subcategoriesUpdated += 1;
    } else if (change.action === "delete") {
      const canDelete = await userOwnsSubcategory(userId, change.id);
      if (!canDelete) continue;
      const deleted = await db
        .delete(catalogSubcategories)
        .where(eq(catalogSubcategories.id, change.id))
        .returning({ id: catalogSubcategories.id });
      if (deleted.length > 0) result.subcategoriesDeleted += 1;
    }
  }

  return result;
}

async function userOwnsCategory(userId: string, categoryId: string): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .select({ id: catalogCategories.id })
    .from(catalogCategories)
    .where(
      and(
        eq(catalogCategories.id, categoryId),
        eq(catalogCategories.userId, userId),
      ),
    )
    .limit(1);

  return rows.length > 0;
}

async function userOwnsSubcategory(userId: string, subcategoryId: string): Promise<boolean> {
  const db = getDb();
  const rows = await db
    .select({ id: catalogSubcategories.id })
    .from(catalogSubcategories)
    .innerJoin(
      catalogCategories,
      eq(catalogSubcategories.categoryId, catalogCategories.id),
    )
    .where(
      and(
        eq(catalogSubcategories.id, subcategoryId),
        eq(catalogCategories.userId, userId),
      ),
    )
    .limit(1);

  return rows.length > 0;
}

export type UserCategoryWithSubs = {
  category: CatalogCategory;
  subcategories: CatalogSubcategory[];
};

export async function listUserCategories(
  userId: string,
): Promise<UserCategoryWithSubs[]> {
  const db = getDb();
  const cats = await db
    .select()
    .from(catalogCategories)
    .where(
      and(
        eq(catalogCategories.userId, userId),
        eq(catalogCategories.isMaster, false),
      ),
    );

  const result: UserCategoryWithSubs[] = [];
  for (const cat of cats) {
    const subs = await db
      .select()
      .from(catalogSubcategories)
      .where(eq(catalogSubcategories.categoryId, cat.id));
    result.push({ category: cat, subcategories: subs });
  }
  return result;
}
