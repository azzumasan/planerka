"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import type { LearningProgress } from "@/lib/types";

export async function saveLearningAnswersAction(day: number, answers: string[]): Promise<LearningProgress> {
  if (answers.length !== 5 || answers.some((a) => !a.trim())) {
    throw new Error("Нужно ответить на все 5 вопросов");
  }

  const db = getDb();
  const now = new Date().toISOString();
  const answersJson = JSON.stringify(answers.map((a) => a.trim()));

  db.prepare(
    `INSERT INTO learning_progress (day, answers, completed_at, updated_at)
     VALUES (:day, :answers, :completed_at, :updated_at)
     ON CONFLICT(day) DO UPDATE SET answers = excluded.answers, updated_at = excluded.updated_at`
  ).run({ day, answers: answersJson, completed_at: now, updated_at: now });

  revalidatePath("/learning");

  const row = db.prepare("SELECT * FROM learning_progress WHERE day = ?").get(day) as Omit<LearningProgress, "answers"> & {
    answers: string;
  };
  return { ...row, answers: JSON.parse(row.answers) as string[] };
}

export async function resetLearningDayAction(day: number): Promise<void> {
  const db = getDb();
  db.prepare("DELETE FROM learning_progress WHERE day = ?").run(day);
  revalidatePath("/learning");
}
