import "server-only";
import { getDb } from "@/lib/db";
import type {
  Book,
  BodyWeightLog,
  FinanceBudget,
  FinanceDebt,
  FinanceGoal,
  FinanceTransaction,
  Habit,
  HabitLog,
  LearningProgress,
  Profile,
  Program,
  ProgramDay,
  ProgramExercise,
  Project,
  ShoppingItem,
  ShoppingPurchase,
  Task,
  WorkoutLog,
  WorkoutLogSet,
} from "@/lib/types";

export function getProfile(): Profile {
  const db = getDb();
  const row = db.prepare("SELECT * FROM profile WHERE id = 1").get() as
    | (Profile & { id: number })
    | undefined;

  if (!row) {
    return {
      full_name: null,
      birth_date: null,
      gender: null,
      height_cm: null,
      weight_kg: null,
      phone: null,
      email: null,
      city: null,
      occupation: null,
      blood_type: null,
      allergies: null,
      about: null,
      updated_at: null,
    };
  }

  const { id: _id, ...profile } = row;
  return profile;
}

export function getTasks(): Task[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM tasks ORDER BY status ASC, due_date IS NULL, due_date ASC, created_at DESC")
    .all() as Task[];
  return rows.map((row) => ({ ...row }));
}

export function getTaskById(id: number): Task | undefined {
  const db = getDb();
  const row = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id) as
    | Task
    | undefined;
  return row ? { ...row } : undefined;
}

export function getPrograms(): Program[] {
  const db = getDb();
  const programRows = db.prepare("SELECT * FROM programs ORDER BY start_date DESC").all() as Omit<
    Program,
    "days"
  >[];
  const dayRows = db.prepare("SELECT * FROM program_days ORDER BY weekday ASC").all() as Omit<
    ProgramDay,
    "exercises"
  >[];
  const exercises = (
    db.prepare("SELECT * FROM program_exercises ORDER BY order_index ASC").all() as ProgramExercise[]
  ).map((e) => ({ ...e }));

  const days: ProgramDay[] = dayRows.map((d) => ({
    ...d,
    exercises: exercises.filter((e) => e.program_day_id === d.id),
  }));

  return programRows.map((p) => ({
    ...p,
    days: days.filter((d) => d.program_id === p.id),
  }));
}

export function getProgramForDate(date: string): Program | undefined {
  return getPrograms().find((p) => p.start_date <= date && date <= p.end_date);
}

export function getAllWorkoutLogs(): WorkoutLog[] {
  const db = getDb();
  const logRows = db
    .prepare("SELECT * FROM workout_logs ORDER BY log_date ASC, id ASC")
    .all() as Omit<WorkoutLog, "sets">[];

  if (logRows.length === 0) return [];

  const logs: WorkoutLog[] = logRows.map((l) => ({ ...l, sets: [] }));

  const ids = logs.map((l) => l.id);
  const placeholders = ids.map(() => "?").join(",");
  const sets = (
    db
      .prepare(`SELECT * FROM workout_log_sets WHERE workout_log_id IN (${placeholders}) ORDER BY set_number ASC`)
      .all(...ids) as WorkoutLogSet[]
  ).map((s) => ({ ...s }));

  for (const log of logs) {
    log.sets = sets.filter((s) => s.workout_log_id === log.id);
  }

  return logs;
}

export function getAllBodyWeights(): BodyWeightLog[] {
  const db = getDb();
  return (
    db.prepare("SELECT * FROM body_weight_logs ORDER BY log_date ASC").all() as BodyWeightLog[]
  ).map((w) => ({ ...w }));
}

export function getHabits(): Habit[] {
  const db = getDb();
  return (
    db.prepare("SELECT * FROM habits WHERE archived = 0 ORDER BY order_index ASC, id ASC").all() as (Omit<
      Habit,
      "archived" | "frequency"
    > & { archived: number; frequency: string | null })[]
  ).map((h) => ({ ...h, archived: !!h.archived, frequency: h.frequency === "weekly" ? "weekly" : "daily" }));
}

export function getAllHabitLogs(): HabitLog[] {
  const db = getDb();
  return (
    db.prepare("SELECT * FROM habit_logs ORDER BY log_date ASC").all() as (Omit<HabitLog, "done"> & {
      done: number;
    })[]
  ).map((l) => ({ ...l, done: !!l.done }));
}

export function getFinanceTransactions(): FinanceTransaction[] {
  const db = getDb();
  return (
    db.prepare("SELECT * FROM finance_transactions ORDER BY tx_date DESC, id DESC").all() as FinanceTransaction[]
  ).map((t) => ({ ...t }));
}

export function getFinanceDebts(): FinanceDebt[] {
  const db = getDb();
  return (
    db.prepare("SELECT * FROM finance_debts ORDER BY order_index ASC").all() as (Omit<
      FinanceDebt,
      "track_balance" | "closed"
    > & { track_balance: number; closed: number })[]
  ).map((d) => ({ ...d, track_balance: !!d.track_balance, closed: !!d.closed }));
}

export function getFinanceGoals(): FinanceGoal[] {
  const db = getDb();
  return (db.prepare("SELECT * FROM finance_goals ORDER BY id ASC").all() as FinanceGoal[]).map((g) => ({ ...g }));
}

export function getFinanceBudgets(): FinanceBudget[] {
  const db = getDb();
  return (db.prepare("SELECT * FROM finance_budgets").all() as FinanceBudget[]).map((b) => ({ ...b }));
}

export function getBooks(): Book[] {
  const db = getDb();
  return (db.prepare("SELECT * FROM books ORDER BY order_index ASC, id ASC").all() as Book[]).map((b) => ({ ...b }));
}

export function getShoppingItems(): ShoppingItem[] {
  const db = getDb();
  return (
    db.prepare("SELECT * FROM shopping_items WHERE archived = 0 ORDER BY order_index ASC, id ASC").all() as (Omit<
      ShoppingItem,
      "mandatory" | "archived"
    > & { mandatory: number; archived: number })[]
  ).map((i) => ({ ...i, mandatory: !!i.mandatory, archived: !!i.archived }));
}

export function getShoppingPurchases(): ShoppingPurchase[] {
  const db = getDb();
  return (db.prepare("SELECT * FROM shopping_purchases").all() as ShoppingPurchase[]).map((p) => ({ ...p }));
}

export function getProjects(): Project[] {
  const db = getDb();
  return (db.prepare("SELECT * FROM projects ORDER BY order_index ASC").all() as Project[]).map((p) => ({
    ...p,
  }));
}

export function getLearningProgress(): LearningProgress[] {
  const db = getDb();
  return (
    db.prepare("SELECT * FROM learning_progress ORDER BY day ASC").all() as (Omit<LearningProgress, "answers"> & {
      answers: string;
    })[]
  ).map((row) => ({ ...row, answers: JSON.parse(row.answers) as string[] }));
}
