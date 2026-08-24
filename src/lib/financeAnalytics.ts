import type { FinanceDebt, FinanceTransaction } from "@/lib/types";

export function monthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function filterByMonth(transactions: FinanceTransaction[], month: string): FinanceTransaction[] {
  return transactions.filter((t) => monthKey(t.tx_date) === month);
}

export function sumByType(transactions: FinanceTransaction[], type: "income" | "expense"): number {
  return transactions.filter((t) => t.type === type).reduce((sum, t) => sum + t.amount, 0);
}

export function spendByCategory(transactions: FinanceTransaction[]): Record<string, number> {
  const result: Record<string, number> = {};
  for (const t of transactions) {
    if (t.type !== "expense" || !t.category) continue;
    result[t.category] = (result[t.category] ?? 0) + t.amount;
  }
  return result;
}

/** День месяца очередного платежа берётся из числа старта кредита. */
export function debtDueDay(debt: FinanceDebt): number {
  return parseInt(debt.start_date.slice(8, 10), 10);
}

/** Кредит ждёт подтверждения в этом месяце: день платежа наступил, а операция за месяц ещё не внесена. */
export function isDebtDueThisMonth(debt: FinanceDebt, transactions: FinanceTransaction[], todayIso: string): boolean {
  if (debt.closed) return false;
  const today = new Date(todayIso);
  const dueDay = debtDueDay(debt);
  if (today.getDate() < dueDay) return false;

  const month = monthKey(todayIso);
  const alreadyPaid = transactions.some(
    (t) => t.debt_id === debt.id && monthKey(t.tx_date) === month && !t.description?.startsWith("Досрочный")
  );
  return !alreadyPaid;
}

export function goalProgress(transactions: FinanceTransaction[], goalId: number): number {
  return transactions.filter((t) => t.goal_id === goalId).reduce((sum, t) => sum + t.amount, 0);
}

export function daysLeftInMonth(todayIso: string): number {
  const d = new Date(todayIso);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return lastDay - d.getDate() + 1;
}

/** Сколько можно тратить в день, чтобы не уйти в минус до конца месяца. */
export function dailyPace(freeAmount: number, daysLeft: number): number {
  if (daysLeft <= 0) return freeAmount;
  return freeAmount / daysLeft;
}

/** Последние N месяцев в формате YYYY-MM, включая текущий, по возрастанию. */
export function lastMonths(todayIso: string, count: number): string[] {
  const result: string[] = [];
  const d = new Date(todayIso);
  for (let i = count - 1; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    result.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`);
  }
  return result;
}

function endOfMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return `${y}-${String(m).padStart(2, "0")}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
}

export type MonthlyPoint = { month: string; label: string; income: number; expense: number; debtRemaining: number; goalSaved: number };

/**
 * Восстанавливает историю по месяцам без хранения снапшотов: текущий остаток долга/цели
 * плюс сумма всех операций ПОСЛЕ конца месяца даёт значение на конец этого месяца.
 */
export function buildMonthlySeries(
  transactions: FinanceTransaction[],
  debts: FinanceDebt[],
  goalId: number | undefined,
  months: string[]
): MonthlyPoint[] {
  const currentDebtTotal = debts
    .filter((d) => d.track_balance && d.remaining_balance != null)
    .reduce((sum, d) => sum + (d.remaining_balance ?? 0), 0);
  const currentGoalTotal = goalId != null ? goalProgress(transactions, goalId) : 0;

  return months.map((month) => {
    const eom = endOfMonth(month);
    const monthTx = filterByMonth(transactions, month);

    const paymentsAfter = transactions
      .filter((t) => t.debt_id != null && t.tx_date > eom)
      .reduce((sum, t) => sum + t.amount, 0);
    const goalContribAfter = transactions
      .filter((t) => goalId != null && t.goal_id === goalId && t.tx_date > eom)
      .reduce((sum, t) => sum + t.amount, 0);

    return {
      month,
      label: new Date(`${month}-01`).toLocaleDateString("ru-RU", { month: "short" }),
      income: sumByType(monthTx, "income"),
      expense: sumByType(monthTx, "expense"),
      debtRemaining: currentDebtTotal + paymentsAfter,
      goalSaved: currentGoalTotal - goalContribAfter,
    };
  });
}
