"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Flame, Plus, Trash2 } from "lucide-react";
import { createHabitAction, archiveHabitAction, toggleHabitLogAction } from "@/lib/habitActions";
import {
  computeStreak,
  computeWeeklyStreak,
  isDoneThisWeek,
  weekDoneDate,
  buildWeekStrip,
  plural,
} from "@/lib/habitStreak";
import type { Habit, HabitFrequency, HabitLog } from "@/lib/types";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const WEEKDAY_SHORT = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];

export default function HabitsDashboard({
  initialHabits,
  initialLogs,
}: {
  initialHabits: Habit[];
  initialLogs: HabitLog[];
}) {
  const [habits, setHabits] = useState(initialHabits);
  const [logs, setLogs] = useState(initialLogs);
  const [newName, setNewName] = useState("");
  const [newFrequency, setNewFrequency] = useState<HabitFrequency>("daily");
  const [pending, startTransition] = useTransition();
  const today = useMemo(() => todayIso(), []);

  const logsByHabit = useMemo(() => {
    const map = new Map<number, HabitLog[]>();
    for (const l of logs) {
      const arr = map.get(l.habit_id) ?? [];
      arr.push(l);
      map.set(l.habit_id, arr);
    }
    return map;
  }, [logs]);

  function handleAdd() {
    const name = newName.trim();
    if (!name) return;
    startTransition(async () => {
      const habit = await createHabitAction(name, newFrequency);
      setHabits((prev) => [...prev, habit]);
      setNewName("");
    });
  }

  function handleToggleToday(habitId: number) {
    const habit = habits.find((h) => h.id === habitId);
    const habitLogs = logsByHabit.get(habitId) ?? [];

    // У недельной привычки отметка могла быть поставлена в другой день этой же недели —
    // снимать нужно именно её, иначе клик создаст вторую отметку вместо снятия.
    const targetDate =
      habit?.frequency === "weekly"
        ? (weekDoneDate(habitLogs, today) ?? today)
        : today;

    startTransition(async () => {
      const log = await toggleHabitLogAction(habitId, targetDate);
      setLogs((prev) => [...prev.filter((l) => !(l.habit_id === habitId && l.log_date === targetDate)), log]);
    });
  }

  function handleDelete(habitId: number) {
    startTransition(async () => {
      await archiveHabitAction(habitId);
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="card p-5">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAdd()}
            placeholder="Новая привычка, например «читать 15 минут»"
            className="flex-1 rounded-lg border border-border bg-bg-elevated-2 px-3 py-2.5 text-sm text-text outline-none focus:border-violet"
          />
          <div className="flex items-center rounded-lg border border-border overflow-hidden text-xs shrink-0">
            <button
              type="button"
              onClick={() => setNewFrequency("daily")}
              className={`px-3 py-2.5 font-medium transition-colors ${newFrequency === "daily" ? "bg-violet-soft text-text" : "text-text-muted hover:text-text"}`}
            >
              Каждый день
            </button>
            <button
              type="button"
              onClick={() => setNewFrequency("weekly")}
              className={`px-3 py-2.5 font-medium border-l border-border transition-colors ${newFrequency === "weekly" ? "bg-violet-soft text-text" : "text-text-muted hover:text-text"}`}
            >
              Раз в неделю
            </button>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            disabled={pending || !newName.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet to-cyan px-4 py-2.5 text-xs font-semibold text-bg disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Добавить
          </button>
        </div>
      </div>

      {habits.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="text-sm text-text-faint">Пока нет ни одной привычки. Добавь первую — и начни серию сегодня.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {habits.map((habit) => {
            const habitLogs = logsByHabit.get(habit.id) ?? [];
            const isWeekly = habit.frequency === "weekly";
            const streak = isWeekly ? computeWeeklyStreak(habitLogs, today) : computeStreak(habitLogs, today);
            const week = buildWeekStrip(habitLogs, today);
            const doneToday = isWeekly
              ? isDoneThisWeek(habitLogs, today)
              : habitLogs.some((l) => l.log_date === today && l.done);

            return (
              <div key={habit.id} className="card p-4 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => handleToggleToday(habit.id)}
                  disabled={pending}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
                  style={{
                    borderColor: doneToday ? "var(--cyan)" : "var(--border)",
                    background: doneToday ? "linear-gradient(135deg, var(--violet), var(--cyan))" : "transparent",
                  }}
                  aria-label={
                    doneToday
                      ? isWeekly
                        ? "Снять отметку за неделю"
                        : "Снять отметку за сегодня"
                      : isWeekly
                        ? "Отметить выполненным на этой неделе"
                        : "Отметить выполненным сегодня"
                  }
                >
                  {doneToday && <Check className="h-4 w-4 text-bg" strokeWidth={3} />}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium text-text truncate">{habit.name}</p>
                    {isWeekly && (
                      <span className="text-[10px] font-mono uppercase text-text-faint border border-border-soft rounded px-1.5 py-0.5 shrink-0">
                        в неделю
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <Flame className="h-3.5 w-3.5" style={{ color: streak > 0 ? "var(--amber)" : "var(--text-faint)" }} />
                    <span
                      className="text-xs font-mono"
                      style={{ color: streak > 0 ? "var(--amber)" : "var(--text-faint)" }}
                    >
                      {isWeekly
                        ? `${streak} ${plural(streak, "неделя", "недели", "недель")} подряд`
                        : `${streak} ${plural(streak, "день", "дня", "дней")} подряд`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {week.map((cell) => (
                    <div key={cell.date} className="flex flex-col items-center gap-1">
                      <span className="text-[9px] font-mono text-text-faint uppercase">
                        {WEEKDAY_SHORT[(new Date(cell.date).getDay() + 6) % 7]}
                      </span>
                      <span
                        className="h-4 w-4 rounded"
                        style={{
                          background: cell.done ? "var(--cyan)" : "var(--bg-elevated-2)",
                          border: cell.isToday ? "1px solid var(--violet)" : "1px solid transparent",
                        }}
                      />
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(habit.id)}
                  disabled={pending}
                  className="text-text-faint hover:text-rose p-1"
                  aria-label="Удалить привычку"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
