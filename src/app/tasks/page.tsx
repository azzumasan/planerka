import {
  getTasks,
  getProgramForDate,
  getAllWorkoutLogs,
  getLearningProgress,
  getHabits,
  getAllHabitLogs,
  getShoppingItems,
  getShoppingPurchases,
  getFinanceDebts,
  getFinanceTransactions,
  getFinanceGoals,
} from "@/lib/queries";
import { LEARNING_CURRICULUM } from "@/lib/learningCurriculum";
import { isDebtDueThisMonth, goalProgress, monthKey } from "@/lib/financeAnalytics";
import {
  isoWeekday,
  trainingsThisWeek,
  habitsDoneToday,
  weeklyHabitsDone,
  quarterOf,
  type AgendaContext,
} from "@/lib/agenda";
import TasksBoard from "@/components/TasksBoard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatTenge(n: number): string {
  return Math.round(n).toLocaleString("ru-RU") + " ₸";
}

export default function TasksPage() {
  const today = todayIso();
  const tasks = getTasks();

  // --- Тренировки ---
  const program = getProgramForDate(today);
  const programDays = program?.days ?? [];
  const programDay = programDays.find((d) => d.weekday === isoWeekday(today));
  const workoutLogs = getAllWorkoutLogs();
  const workoutDoneToday = workoutLogs.some((l) => l.log_date === today);
  const week = trainingsThisWeek(programDays, workoutLogs, today);

  // --- Обучение ---
  const learningProgress = getLearningProgress();
  const completedDays = new Set(learningProgress.map((p) => p.day));
  const nextTopic = LEARNING_CURRICULUM.find((t) => !completedDays.has(t.day));

  // --- Привычки ---
  const habits = getHabits();
  const habitLogs = getAllHabitLogs();
  const dailyHabits = habits.filter((h) => h.frequency === "daily");
  const weeklyHabits = habits.filter((h) => h.frequency === "weekly");

  // --- Покупки ---
  const shoppingItems = getShoppingItems();
  const shoppingPurchases = getShoppingPurchases();
  const month = monthKey(today);
  const boughtIds = new Set(shoppingPurchases.filter((p) => p.month === month).map((p) => p.item_id));
  const mandatoryItems = shoppingItems.filter((i) => i.mandatory);
  const mandatoryBought = mandatoryItems.filter((i) => boughtIds.has(i.id)).length;

  // --- Финансы ---
  const debts = getFinanceDebts();
  const transactions = getFinanceTransactions();
  const dueDebts = debts.filter((d) => isDebtDueThisMonth(d, transactions, today));
  const openDebts = debts.filter((d) => !d.closed);
  const debtRemaining = openDebts
    .filter((d) => d.track_balance && d.remaining_balance != null)
    .reduce((sum, d) => sum + (d.remaining_balance ?? 0), 0);
  const goal = getFinanceGoals()[0];
  const goalSaved = goal ? goalProgress(transactions, goal.id) : 0;

  const context: AgendaContext = {
    day: [
      {
        label: "Тренировка",
        value: programDay ? (workoutDoneToday ? "записана" : programDay.label) : "день отдыха",
        hint: programDay && !workoutDoneToday ? `${programDay.exercises.length} упражнений` : undefined,
        href: "/health",
      },
      {
        label: "Обучение",
        value: nextTopic ? `День ${nextTopic.day}` : "курс пройден",
        hint: nextTopic?.title,
        href: "/learning",
      },
      {
        label: "Привычки",
        value: `${habitsDoneToday(habits, habitLogs, today)} из ${dailyHabits.length}`,
        href: "/habits",
      },
    ],
    week: [
      {
        label: "Тренировки",
        value: `${week.done} из ${week.planned}`,
        hint: programDays.map((d) => d.label.split(" ")[0]).join(" · "),
        href: "/health",
      },
      {
        label: "Привычки недели",
        value: `${weeklyHabitsDone(habits, habitLogs, today)} из ${weeklyHabits.length}`,
        href: "/habits",
      },
    ],
    month: [
      {
        label: "Обязательные покупки",
        value: `${mandatoryBought} из ${mandatoryItems.length}`,
        href: "/shopping",
      },
      {
        label: "Платежи по кредитам",
        value: dueDebts.length > 0 ? `${dueDebts.length} ждут` : "все внесены",
        href: "/finance",
      },
      {
        label: "Прогресс курса",
        value: `${learningProgress.length} из 30`,
        href: "/learning",
      },
    ],
    quarter: [
      {
        label: "Остаток по кредитам",
        value: formatTenge(debtRemaining),
        hint: `${openDebts.length} активных`,
        href: "/finance",
      },
    ],
    year: goal
      ? [
          {
            label: goal.name,
            value: `${formatTenge(goalSaved)} из ${formatTenge(goal.target_amount)}`,
            href: "/finance",
          },
        ]
      : [],
  };

  const quarter = quarterOf(today);

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="02 · Задачи и цели"
        title="Повестка"
        subtitle={`Всё по горизонтам — от дня до года. Сейчас ${quarter}-й квартал.`}
      />
      <TasksBoard initialTasks={tasks} context={context} />
    </div>
  );
}
