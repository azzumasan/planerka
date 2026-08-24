"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import type { ShoppingItem, ShoppingPurchase } from "@/lib/types";

type RawItemRow = Omit<ShoppingItem, "mandatory" | "archived"> & { mandatory: number; archived: number };

function toItem(row: RawItemRow): ShoppingItem {
  return { ...row, mandatory: !!row.mandatory, archived: !!row.archived };
}

export async function createShoppingItemAction(input: {
  name: string;
  category: string;
  mandatory: boolean;
  price: number | null;
}): Promise<ShoppingItem> {
  const db = getDb();
  const maxOrder = db.prepare("SELECT COALESCE(MAX(order_index), -1) AS m FROM shopping_items").get() as { m: number };

  const result = db
    .prepare(
      `INSERT INTO shopping_items (name, category, mandatory, price, order_index, created_at)
       VALUES (:name, :category, :mandatory, :price, :order_index, :created_at)`
    )
    .run({
      name: input.name,
      category: input.category,
      mandatory: input.mandatory ? 1 : 0,
      price: input.price,
      order_index: maxOrder.m + 1,
      created_at: new Date().toISOString(),
    });

  revalidatePath("/shopping");
  return toItem(db.prepare("SELECT * FROM shopping_items WHERE id = ?").get(Number(result.lastInsertRowid)) as RawItemRow);
}

export async function updateShoppingItemAction(
  id: number,
  patch: { name?: string; price?: number | null; mandatory?: boolean }
): Promise<ShoppingItem> {
  const db = getDb();
  const current = db.prepare("SELECT * FROM shopping_items WHERE id = ?").get(id) as RawItemRow;

  db.prepare("UPDATE shopping_items SET name = :name, price = :price, mandatory = :mandatory WHERE id = :id").run({
    id,
    name: patch.name ?? current.name,
    price: patch.price !== undefined ? patch.price : current.price,
    mandatory: patch.mandatory !== undefined ? (patch.mandatory ? 1 : 0) : current.mandatory,
  });

  revalidatePath("/shopping");
  return toItem(db.prepare("SELECT * FROM shopping_items WHERE id = ?").get(id) as RawItemRow);
}

export async function archiveShoppingItemAction(id: number): Promise<void> {
  const db = getDb();
  db.prepare("UPDATE shopping_items SET archived = 1 WHERE id = ?").run(id);
  revalidatePath("/shopping");
}

/** Отметка "куплено в этом месяце" — повторный вызов снимает отметку. */
export async function toggleShoppingPurchaseAction(
  itemId: number,
  month: string
): Promise<ShoppingPurchase | null> {
  const db = getDb();

  const existing = db
    .prepare("SELECT * FROM shopping_purchases WHERE item_id = ? AND month = ?")
    .get(itemId, month) as ShoppingPurchase | undefined;

  if (existing) {
    db.prepare("DELETE FROM shopping_purchases WHERE id = ?").run(existing.id);
    revalidatePath("/shopping");
    return null;
  }

  const result = db
    .prepare("INSERT INTO shopping_purchases (item_id, month) VALUES (?, ?)")
    .run(itemId, month);

  revalidatePath("/shopping");
  return { id: Number(result.lastInsertRowid), item_id: itemId, month };
}
