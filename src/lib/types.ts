export type Profile = {
  full_name: string | null;
  birth_date: string | null;
  gender: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  phone: string | null;
  email: string | null;
  city: string | null;
  occupation: string | null;
  blood_type: string | null;
  allergies: string | null;
  about: string | null;
  updated_at: string | null;
};

export type TaskCategory =
  | "work"
  | "health"
  | "personal"
  | "finance"
  | "learning"
  | "other";

export type TaskPriority = "low" | "medium" | "high";

export type TaskStatus = "active" | "done";

export type TaskPeriod = "day" | "week" | "month" | "quarter" | "year";

export type Task = {
  id: number;
  title: string;
  description: string | null;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string | null;
  period: TaskPeriod;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
};

export const TASK_CATEGORIES: { value: TaskCategory; label: string }[] = [
  { value: "work", label: "Работа" },
  { value: "health", label: "Здоровье" },
  { value: "personal", label: "Личное" },
  { value: "finance", label: "Финансы" },
  { value: "learning", label: "Обучение" },
  { value: "other", label: "Другое" },
];

export const TASK_PRIORITIES: { value: TaskPriority; label: string }[] = [
  { value: "low", label: "Низкий" },
  { value: "medium", label: "Средний" },
  { value: "high", label: "Высокий" },
];

export const TASK_PERIODS: { value: TaskPeriod; label: string }[] = [
  { value: "day", label: "День" },
  { value: "week", label: "Неделя" },
  { value: "month", label: "Месяц" },
  { value: "quarter", label: "Квартал" },
  { value: "year", label: "Год" },
];

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

export type DraftTask = {
  title: string;
  category: TaskCategory;
  priority: TaskPriority;
};

export const WEEKDAYS: { value: number; label: string; short: string }[] = [
  { value: 1, label: "Понедельник", short: "Пн" },
  { value: 2, label: "Вторник", short: "Вт" },
  { value: 3, label: "Среда", short: "Ср" },
  { value: 4, label: "Четверг", short: "Чт" },
  { value: 5, label: "Пятница", short: "Пт" },
  { value: 6, label: "Суббота", short: "Сб" },
  { value: 7, label: "Воскресенье", short: "Вс" },
];

export type ProgramExercise = {
  id: number;
  program_day_id: number;
  order_index: number;
  name: string;
  target_sets: number;
  target_reps: string;
  target_weight_kg: number | null;
  notes: string | null;
};

export type ProgramDay = {
  id: number;
  program_id: number;
  weekday: number;
  label: string;
  exercises: ProgramExercise[];
};

export type Program = {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  created_at: string;
  days: ProgramDay[];
};

export type ProgramExerciseInput = {
  name: string;
  target_sets: number;
  target_reps: string;
  target_weight_kg: number | null;
  notes: string | null;
};

export type ProgramDayInput = {
  weekday: number;
  label: string;
  exercises: ProgramExerciseInput[];
};

export type ProgramInput = {
  name: string;
  start_date: string;
  end_date: string;
  days: ProgramDayInput[];
};

export type WorkoutLogSet = {
  id: number;
  workout_log_id: number;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  duration_sec: number | null;
};

export type WorkoutLog = {
  id: number;
  log_date: string;
  program_exercise_id: number | null;
  exercise_name: string;
  notes: string | null;
  created_at: string;
  sets: WorkoutLogSet[];
};

export type WorkoutSetInput = {
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  duration_sec: number | null;
};

export type BodyWeightLog = {
  id: number;
  log_date: string;
  weight_kg: number;
  created_at: string;
};

export type LearningProgress = {
  day: number;
  answers: string[];
  completed_at: string;
  updated_at: string;
};

export type HabitFrequency = "daily" | "weekly";

export type Habit = {
  id: number;
  name: string;
  frequency: HabitFrequency;
  order_index: number;
  archived: boolean;
  created_at: string;
};

export type HabitLog = {
  id: number;
  habit_id: number;
  log_date: string;
  done: boolean;
};

export type Project = {
  id: number;
  slug: string;
  name: string;
  order_index: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type FinanceTxType = "income" | "expense";

export type FinanceTransaction = {
  id: number;
  type: FinanceTxType;
  amount: number;
  category: string | null;
  description: string | null;
  tx_date: string;
  debt_id: number | null;
  goal_id: number | null;
  created_at: string;
};

export type FinanceDebt = {
  id: number;
  name: string;
  monthly_payment: number;
  start_date: string;
  end_date: string;
  remaining_balance: number | null;
  track_balance: boolean;
  closed: boolean;
  order_index: number;
  created_at: string;
};

export type FinanceGoal = {
  id: number;
  name: string;
  target_amount: number;
  created_at: string;
};

export type FinanceBudget = {
  category: string;
  monthly_limit: number;
};

export type BookStatus = "planned" | "reading" | "done";

export type Book = {
  id: number;
  title: string;
  author: string | null;
  category: string;
  status: BookStatus;
  notes: string | null;
  order_index: number;
  created_at: string;
};

/** Категории чтения подобраны под конкретные пробелы, а не «для общего развития». */
export const BOOK_CATEGORIES: { name: string; why: string }[] = [
  {
    name: "Профессия (BA/PM)",
    why: "Продуктовое мышление, работа с требованиями, аналитика данных — прямо в профессию.",
  },
  {
    name: "Психология решений",
    why: "Как люди на самом деле выбирают: база и для продукта, и для продаж, и для собственных трат.",
  },
  {
    name: "Финансы",
    why: "Личные финансы и психология денег — под текущую задачу выхода из кредитов.",
  },
  {
    name: "Классика",
    why: "Параллельно, для языка и мышления — 10-15 страниц перед сном.",
  },
];

export type ShoppingItem = {
  id: number;
  name: string;
  category: string;
  mandatory: boolean;
  price: number | null;
  order_index: number;
  archived: boolean;
  created_at: string;
};

export type ShoppingPurchase = {
  id: number;
  item_id: number;
  month: string;
};

export const SHOPPING_CATEGORIES = ["Продукты", "Хозтовары"] as const;

export const FINANCE_EXPENSE_CATEGORIES = ["Еда", "Транспорт", "Жильё", "Остальное"] as const;
export const FINANCE_INCOME_CATEGORIES = ["Зарплата", "Фриланс", "Подарок", "Другое"] as const;
