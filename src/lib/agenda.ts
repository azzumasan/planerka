import type { Habit, HabitLog, ProgramDay, WorkoutLog } from "@/lib/types";

/** Сводка по каждому горизонту — то, что тянется из других разделов, а не из задач. */
export type HorizonContext = {
  label: string;
  value: string;
  href: string;
  hint?: string;
};

export type AgendaContext = {
  day: HorizonContext[];
  week: HorizonContext[];
  month: HorizonContext[];
  quarter: HorizonContext[];
  year: HorizonContext[];
};

export function isoWeekday(dateStr: string): number {
  const jsDay = new Date(dateStr).getDay();
  return jsDay === 0 ? 7 : jsDay;
}

/** Понедельник недели, в которую попадает дата. */
export function weekStart(dateStr: string): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function quarterOf(dateStr: string): number {
  return Math.floor(new Date(dateStr).getMonth() / 3) + 1;
}

/** Сколько тренировочных дней программы уже отработано на текущей неделе. */
export function trainingsThisWeek(
  programDays: ProgramDay[],
  logs: WorkoutLog[],
  todayIso: string
): { done: number; planned: number } {
  const start = weekStart(todayIso);
  const doneDates = new Set(
    logs.filter((l) => weekStart(l.log_date) === start).map((l) => l.log_date)
  );
  return { done: doneDates.size, planned: programDays.length };
}

export function habitsDoneToday(habits: Habit[], logs: HabitLog[], todayIso: string): number {
  const dailyIds = new Set(habits.filter((h) => h.frequency === "daily").map((h) => h.id));
  return logs.filter((l) => l.done && l.log_date === todayIso && dailyIds.has(l.habit_id)).length;
}

export function weeklyHabitsDone(habits: Habit[], logs: HabitLog[], todayIso: string): number {
  const weeklyIds = new Set(habits.filter((h) => h.frequency === "weekly").map((h) => h.id));
  const start = weekStart(todayIso);
  const done = new Set(
    logs
      .filter((l) => l.done && weeklyIds.has(l.habit_id) && weekStart(l.log_date) === start)
      .map((l) => l.habit_id)
  );
  return done.size;
}
