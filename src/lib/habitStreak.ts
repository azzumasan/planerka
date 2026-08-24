import type { HabitLog } from "@/lib/types";

function isoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function addDays(dateStr: string, delta: number): string {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + delta);
  return isoDate(d);
}

/**
 * Текущая серия дней подряд, где привычка выполнена.
 * Сегодняшний день, ещё не отмеченный, серию не обрывает — обрывают только пропущенные дни до него.
 */
export function computeStreak(logs: HabitLog[], todayIso: string): number {
  const doneDates = new Set(logs.filter((l) => l.done).map((l) => l.log_date));

  let cursor = doneDates.has(todayIso) ? todayIso : addDays(todayIso, -1);
  let streak = 0;
  while (doneDates.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Понедельник недели, в которую попадает дата. */
function weekStart(dateStr: string): string {
  const d = new Date(dateStr);
  const shift = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - shift);
  return isoDate(d);
}

/**
 * Серия недель подряд, где привычка выполнена хотя бы раз.
 * Текущая неделя, пока пустая, серию не обрывает.
 */
export function computeWeeklyStreak(logs: HabitLog[], todayIso: string): number {
  const doneWeeks = new Set(logs.filter((l) => l.done).map((l) => weekStart(l.log_date)));

  const thisWeek = weekStart(todayIso);
  let cursor = doneWeeks.has(thisWeek) ? thisWeek : addDays(thisWeek, -7);
  let streak = 0;
  while (doneWeeks.has(cursor)) {
    streak++;
    cursor = addDays(cursor, -7);
  }
  return streak;
}

/** Выполнена ли недельная привычка на текущей неделе. */
export function isDoneThisWeek(logs: HabitLog[], todayIso: string): boolean {
  return weekDoneDate(logs, todayIso) !== null;
}

/** Дата, в которую недельная привычка была отмечена на текущей неделе (или null). */
export function weekDoneDate(logs: HabitLog[], todayIso: string): string | null {
  const thisWeek = weekStart(todayIso);
  return logs.find((l) => l.done && weekStart(l.log_date) === thisWeek)?.log_date ?? null;
}

/** Русское склонение: 1 день, 2 дня, 5 дней (с учётом 11-14 и составных чисел). */
export function plural(n: number, one: string, few: string, many: string): string {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 14) return many;
  const mod10 = n % 10;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}

export type WeekCell = { date: string; done: boolean; isToday: boolean };

/** Последние 7 дней (включая сегодня) для мини-полоски привычки. */
export function buildWeekStrip(logs: HabitLog[], todayIso: string): WeekCell[] {
  const doneDates = new Set(logs.filter((l) => l.done).map((l) => l.log_date));
  const cells: WeekCell[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = addDays(todayIso, -i);
    cells.push({ date, done: doneDates.has(date), isToday: date === todayIso });
  }
  return cells;
}
