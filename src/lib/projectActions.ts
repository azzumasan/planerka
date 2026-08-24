"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import type { Project } from "@/lib/types";

export async function saveProjectNotesAction(id: number, notes: string): Promise<Project> {
  const db = getDb();
  const now = new Date().toISOString();

  db.prepare("UPDATE projects SET notes = :notes, updated_at = :updated_at WHERE id = :id").run({
    id,
    notes,
    updated_at: now,
  });

  revalidatePath("/projects");

  const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as Project;
  return { ...row };
}
