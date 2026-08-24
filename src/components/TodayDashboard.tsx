"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Dumbbell,
  Flame,
  GraduationCap,
  ListChecks,
  Wallet,
} from "lucide-react";
import { toggleTaskAction } from "@/lib/actions";
import { toggleHabitLogAction } from "@/lib/habitActions";
import { computeStreak } from "@/lib/habitStreak";
import type { Habit, HabitLog, ProgramDay, Task } from "@/lib/types";

function formatTenge(n: number): string {
  return Math.round(n).toLocaleString("ru-RU") + " ₸";
}

export type TodayData = {
  today: string;
  tasks: Task[];
  overdueCount: number;
  habits: Habit[];
  habitLogs: HabitLog[];
  programDay: ProgramDay | undefined;
  workoutDone: boolean;
  learningDay: number | null;
  learningTitle: string | null;
  learningTotalDone: number;
  freeThisMonth: number;
  daysLeft: number;
  dueDebtCount: number;
};

export default function TodayDashboard({ data }: { data: TodayData }) {
  const [tasks, setTasks] = useState(data.tasks);
  const [habitLogs, setHabitLogs] = useState(data.habitLogs);
  const [pending, startTransition] = useTransition();

  const logsByHabit = useMemo(() => {
    const map = new Map<number, HabitLog[]>();
    for (const l of habitLogs) {
      const arr = map.get(l.habit_id) ?? [];
      arr.push(l);
      map.set(l.habit_id, arr);
    }
    return map;
  }, [habitLogs]);

  function handleToggleTask(task: Task) {
    const nextDone = task.status !== "done";
    startTransition(async () => {
      await toggleTaskAction(task.id, nextDone);
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: nextDone ? "done" : "active" } : t))
      );
    });
  }

  function handleToggleHabit(habitId: number) {
    startTransition(async () => {
      const log = await toggleHabitLogAction(habitId, data.today);
      setHabitLogs((prev) => [
        ...prev.filter((l) => !(l.habit_id === habitId && l.log_date === data.today)),
        log,
      ]);
    });
  }

  const activeTasks = tasks.filter((t) => t.status !== "done");
  const doneTasksCount = tasks.length - activeTasks.length;
  const habitsDoneToday = data.habits.filter((h) =>
    (logsByHabit.get(h.id) ?? []).some((l) => l.log_date === data.today && l.done)
  ).length;

  return (
    <div className="flex flex-col gap-5">
      {(data.dueDebtCount > 0 || data.freeThisMonth < 0) && (
        <div className="flex items-center gap-3 rounded-xl border border-amber/40 bg-amber-soft px-4 py-3">
          <AlertTriangle className="h-4 w-4 text-amber shrink-0" />
          <p className="text-sm text-text flex-1">
            {data.dueDebtCount > 0
              ? `${data.dueDebtCount} ${data.dueDebtCount === 1 ? "платёж ждёт" : "платежа ждут"} подтверждения`
              : `Расходы превысили доход на ${formatTenge(-data.freeThisMonth)}`}
          </p>
          <Link href="/finance" className="text-xs font-semibold text-amber hover:opacity-80 shrink-0">
            Открыть →
          </Link>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-5">
        <Card
          icon={<ListChecks className="h-4 w-4 text-violet" />}
          title="Задачи"
          meta={`${doneTasksCount} из ${tasks.length}`}
          href="/tasks"
        >
          {tasks.length === 0 ? (
            <Empty text="На сегодня задач нет." />
          ) : (
            <div className="flex flex-col gap-1.5">
              {tasks.slice(0, 5).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleToggleTask(t)}
                  disabled={pending}
                  className="flex items-center gap-2.5 text-left group"
                >
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-colors"
                    style={{
                      borderColor: t.status === "done" ? "var(--cyan)" : "var(--border)",
                      background:
                        t.status === "done" ? "linear-gradient(135deg, var(--violet), var(--cyan))" : "transparent",
                    }}
                  >
                    {t.status === "done" && <Check className="h-2.5 w-2.5 text-bg" strokeWidth={4} />}
                  </span>
                  <span
                    className={`text-sm truncate ${t.status === "done" ? "text-text-faint line-through" : "text-text"}`}
                  >
                    {t.title}
                  </span>
                </button>
              ))}
              {data.overdueCount > 0 && (
                <p className="text-xs text-rose mt-1">просрочено: {data.overdueCount}</p>
              )}
            </div>
          )}
        </Card>

        <Card
          icon={<Flame className="h-4 w-4 text-amber" />}
          title="Привычки"
          meta={`${habitsDoneToday} из ${data.habits.length}`}
          href="/habits"
        >
          {data.habits.length === 0 ? (
            <Empty text="Привычек пока нет." />
          ) : (
            <div className="flex flex-col gap-1.5">
              {data.habits.slice(0, 5).map((h) => {
                const logs = logsByHabit.get(h.id) ?? [];
                const done = logs.some((l) => l.log_date === data.today && l.done);
                const streak = computeStreak(logs, data.today);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => handleToggleHabit(h.id)}
                    disabled={pending}
                    className="flex items-center gap-2.5 text-left"
                  >
                    <span
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors"
                      style={{
                        borderColor: done ? "var(--cyan)" : "var(--border)",
                        background: done ? "linear-gradient(135deg, var(--violet), var(--cyan))" : "transparent",
                      }}
                    >
                      {done && <Check className="h-2.5 w-2.5 text-bg" strokeWidth={4} />}
                    </span>
                    <span className={`text-sm truncate flex-1 ${done ? "text-text-faint" : "text-text"}`}>{h.name}</span>
                    {streak > 0 && (
                      <span className="text-xs font-mono text-amber shrink-0">{streak}🔥</span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card
          icon={<Dumbbell className="h-4 w-4 text-cyan" />}
          title="Тренировка"
          meta={data.workoutDone ? "записана" : data.programDay ? "по плану" : "отдых"}
          href="/health"
        >
          {!data.programDay ? (
            <Empty text="Сегодня день отдыха." />
          ) : (
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-text mb-1">{data.programDay.label}</p>
              {data.programDay.exercises.slice(0, 4).map((e) => (
                <p key={e.id} className="text-xs text-text-muted truncate">
                  {e.name}
                  <span className="text-text-faint font-mono">
                    {" "}
                    · {e.target_sets}×{e.target_reps}
                  </span>
                </p>
              ))}
              {data.programDay.exercises.length > 4 && (
                <p className="text-xs text-text-faint">и ещё {data.programDay.exercises.length - 4}</p>
              )}
            </div>
          )}
        </Card>

        <Card
          icon={<GraduationCap className="h-4 w-4 text-violet" />}
          title="Обучение"
          meta={`${data.learningTotalDone} из 30`}
          href="/learning"
        >
          {data.learningDay == null ? (
            <Empty text="Курс пройден полностью." />
          ) : (
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-cyan mb-1">
                День {data.learningDay}
              </p>
              <p className="text-sm text-text leading-snug">{data.learningTitle}</p>
            </div>
          )}
        </Card>
      </div>

      <Card
        icon={<Wallet className="h-4 w-4 text-cyan" />}
        title="Финансы"
        meta={`${data.daysLeft} дн. до конца месяца`}
        href="/finance"
      >
        {data.freeThisMonth >= 0 ? (
          <p className="text-sm text-text">
            Свободно <span className="font-mono text-cyan font-semibold">{formatTenge(data.freeThisMonth)}</span> — до{" "}
            <span className="font-mono text-violet font-semibold">
              {formatTenge(data.freeThisMonth / Math.max(1, data.daysLeft))}/день
            </span>
          </p>
        ) : (
          <p className="text-sm text-rose">Перерасход: {formatTenge(-data.freeThisMonth)}</p>
        )}
      </Card>
    </div>
  );
}

function Card({
  icon,
  title,
  meta,
  href,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  meta: string;
  href: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-5 flex flex-col">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          {icon}
          <h2 className="font-display text-sm font-semibold text-text">{title}</h2>
        </div>
        <span className="text-xs font-mono text-text-faint">{meta}</span>
      </div>
      <div className="flex-1">{children}</div>
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-xs font-medium text-text-muted hover:text-violet transition-colors mt-3"
      >
        Открыть
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="text-sm text-text-faint">{text}</p>;
}
