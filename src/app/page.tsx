import {
  getTasks,
  getHabits,
  getAllHabitLogs,
  getProgramForDate,
  getAllWorkoutLogs,
  getLearningProgress,
  getFinanceTransactions,
  getFinanceDebts,
} from "@/lib/queries";
import { LEARNING_CURRICULUM } from "@/lib/learningCurriculum";
import { filterByMonth, sumByType, monthKey, daysLeftInMonth, isDebtDueThisMonth } from "@/lib/financeAnalytics";
import TodayDashboard, { type TodayData } from "@/components/TodayDashboard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isoWeekday(dateStr: string): number {
  const jsDay = new Date(dateStr).getDay();
  return jsDay === 0 ? 7 : jsDay;
}

export default function TodayPage() {
  const today = todayIso();

  const allTasks = getTasks();
  const tasks = allTasks.filter((t) => t.period === "day" && (t.due_date == null || t.due_date <= today));
  const overdueCount = allTasks.filter(
    (t) => t.status !== "done" && t.due_date != null && t.due_date < today
  ).length;

  const program = getProgramForDate(today);
  const programDay = program?.days.find((d) => d.weekday === isoWeekday(today));
  const workoutDone = getAllWorkoutLogs().some((l) => l.log_date === today);

  const learningProgress = getLearningProgress();
  const completedDays = new Set(learningProgress.map((p) => p.day));
  const nextTopic = LEARNING_CURRICULUM.find((t) => !completedDays.has(t.day));

  const transactions = getFinanceTransactions();
  const monthTx = filterByMonth(transactions, monthKey(today));
  const freeThisMonth = sumByType(monthTx, "income") - sumByType(monthTx, "expense");
  const dueDebtCount = getFinanceDebts().filter((d) => isDebtDueThisMonth(d, transactions, today)).length;

  const data: TodayData = {
    today,
    tasks,
    overdueCount,
    habits: getHabits(),
    habitLogs: getAllHabitLogs(),
    programDay,
    workoutDone,
    learningDay: nextTopic?.day ?? null,
    learningTitle: nextTopic?.title ?? null,
    learningTotalDone: learningProgress.length,
    freeThisMonth,
    daysLeft: daysLeftInMonth(today),
    dueDebtCount,
  };

  const dateLabel = new Date(today).toLocaleDateString("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow={dateLabel} title="Сегодня" subtitle="Всё, что запланировано на день — в одном месте." />
      <TodayDashboard data={data} />
    </div>
  );
}
