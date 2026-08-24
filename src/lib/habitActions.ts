"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import type { Habit, HabitFrequency, HabitLog } from "@/lib/types";

function nowIso(): string {
  return new Date().toISOString();
}

export async function createHabitAction(name: string, frequency: HabitFrequency = "daily"): Promise<Habit> {
  const db = getDb();
  const now = nowIso();

  const maxOrder = db.prepare("SELECT COALESCE(MAX(order_index), -1) AS m FROM habits").get() as { m: number };

  const result = db
    .prepare(
      "INSERT INTO habits (name, frequency, order_index, created_at) VALUES (:name, :frequency, :order_index, :created_at)"
    )
    .run({ name, frequency, order_index: maxOrder.m + 1, created_at: now });

  const row = db.prepare("SELECT * FROM habits WHERE id = ?").get(Number(result.lastInsertRowid)) as Omit<
    Habit,
    "archived" | "frequency"
  > & { archived: number; frequency: string | null };

  revalidatePath("/habits");
  return { ...row, archived: !!row.archived, frequency: row.frequency === "weekly" ? "weekly" : "daily" };
}

export async function archiveHabitAction(id: number): Promise<void> {
  const db = getDb();
  db.prepare("UPDATE habits SET archived = 1 WHERE id = ?").run(id);
  revalidatePath("/habits");
}

export async function toggleHabitLogAction(habitId: number, date: string): Promise<HabitLog> {
  const db = getDb();

  const existing = db
    .prepare("SELECT * FROM habit_logs WHERE habit_id = ? AND log_date = ?")
    .get(habitId, date) as (Omit<HabitLog, "done"> & { done: number }) | undefined;

  let row: (Omit<HabitLog, "done"> & { done: number }) | undefined;

  if (existing) {
    const nextDone = existing.done ? 0 : 1;
    db.prepare("UPDATE habit_logs SET done = ? WHERE id = ?").run(nextDone, existing.id);
    row = { ...existing, done: nextDone };
  } else {
    const result = db
      .prepare("INSERT INTO habit_logs (habit_id, log_date, done) VALUES (?, ?, 1)")
      .run(habitId, date);
    row = { id: Number(result.lastInsertRowid), habit_id: habitId, log_date: date, done: 1 };
  }

  revalidatePath("/habits");
  return { ...row, done: !!row.done };
}
