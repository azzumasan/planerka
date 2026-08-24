"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import type { Book, BookStatus } from "@/lib/types";

export async function createBookAction(input: {
  title: string;
  author: string | null;
  category: string;
}): Promise<Book> {
  const db = getDb();
  const maxOrder = db.prepare("SELECT COALESCE(MAX(order_index), -1) AS m FROM books").get() as { m: number };

  const result = db
    .prepare(
      `INSERT INTO books (title, author, category, order_index, created_at)
       VALUES (:title, :author, :category, :order_index, :created_at)`
    )
    .run({
      title: input.title,
      author: input.author,
      category: input.category,
      order_index: maxOrder.m + 1,
      created_at: new Date().toISOString(),
    });

  revalidatePath("/learning/books");
  return { ...(db.prepare("SELECT * FROM books WHERE id = ?").get(Number(result.lastInsertRowid)) as Book) };
}

export async function setBookStatusAction(id: number, status: BookStatus): Promise<Book> {
  const db = getDb();
  db.prepare("UPDATE books SET status = ? WHERE id = ?").run(status, id);
  revalidatePath("/learning/books");
  return { ...(db.prepare("SELECT * FROM books WHERE id = ?").get(id) as Book) };
}

export async function deleteBookAction(id: number): Promise<void> {
  const db = getDb();
  db.prepare("DELETE FROM books WHERE id = ?").run(id);
  revalidatePath("/learning/books");
}
