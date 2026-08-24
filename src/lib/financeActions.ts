"use server";

import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import type { FinanceDebt, FinanceGoal, FinanceTransaction, FinanceTxType } from "@/lib/types";

type RawDebtRow = Omit<FinanceDebt, "track_balance" | "closed"> & { track_balance: number; closed: number };

function nowIso(): string {
  return new Date().toISOString();
}

export async function addTransactionAction(input: {
  type: FinanceTxType;
  amount: number;
  category: string;
  description: string | null;
  tx_date: string;
}): Promise<FinanceTransaction> {
  const db = getDb();
  const now = nowIso();

  const result = db
    .prepare(
      `INSERT INTO finance_transactions (type, amount, category, description, tx_date, created_at)
       VALUES (:type, :amount, :category, :description, :tx_date, :created_at)`
    )
    .run({
      type: input.type,
      amount: input.amount,
      category: input.category,
      description: input.description,
      tx_date: input.tx_date,
      created_at: now,
    });

  revalidatePath("/finance");
  const row = db.prepare("SELECT * FROM finance_transactions WHERE id = ?").get(Number(result.lastInsertRowid)) as FinanceTransaction;
  return { ...row };
}

export async function deleteTransactionAction(id: number): Promise<void> {
  const db = getDb();
  db.prepare("DELETE FROM finance_transactions WHERE id = ?").run(id);
  revalidatePath("/finance");
}

/** Подтверждение планового ежемесячного платежа по кредиту (из баннера напоминаний). */
export async function payDebtScheduledAction(
  debtId: number,
  txDate: string
): Promise<{ transaction: FinanceTransaction; debt: FinanceDebt }> {
  const db = getDb();
  const now = nowIso();

  const debt = db.prepare("SELECT * FROM finance_debts WHERE id = ?").get(debtId) as RawDebtRow;

  const result = db
    .prepare(
      `INSERT INTO finance_transactions (type, amount, category, description, tx_date, debt_id, created_at)
       VALUES ('expense', :amount, 'Кредит', :description, :tx_date, :debt_id, :created_at)`
    )
    .run({ amount: debt.monthly_payment, description: debt.name, tx_date: txDate, debt_id: debtId, created_at: now });

  if (debt.remaining_balance != null) {
    const nextBalance = Math.max(0, debt.remaining_balance - debt.monthly_payment);
    db.prepare("UPDATE finance_debts SET remaining_balance = ?, closed = ? WHERE id = ?").run(
      nextBalance,
      nextBalance === 0 ? 1 : 0,
      debtId
    );
  }

  revalidatePath("/finance");
  const txRow = db.prepare("SELECT * FROM finance_transactions WHERE id = ?").get(Number(result.lastInsertRowid)) as FinanceTransaction;
  const debtRow = db.prepare("SELECT * FROM finance_debts WHERE id = ?").get(debtId) as RawDebtRow;
  return {
    transaction: { ...txRow },
    debt: { ...debtRow, track_balance: !!debtRow.track_balance, closed: !!debtRow.closed },
  };
}

/** Разовый досрочный платёж сверх графика — списывает с остатка, закрывает кредит при достижении нуля. */
export async function payDebtExtraAction(
  debtId: number,
  amount: number
): Promise<{ transaction: FinanceTransaction; debt: FinanceDebt }> {
  const db = getDb();
  const now = nowIso();

  const debt = db.prepare("SELECT * FROM finance_debts WHERE id = ?").get(debtId) as RawDebtRow;

  const result = db
    .prepare(
      `INSERT INTO finance_transactions (type, amount, category, description, tx_date, debt_id, created_at)
       VALUES ('expense', :amount, 'Кредит', :description, :tx_date, :debt_id, :created_at)`
    )
    .run({
      amount,
      description: `Досрочный платёж — ${debt.name}`,
      tx_date: now.slice(0, 10),
      debt_id: debtId,
      created_at: now,
    });

  const nextBalance = debt.remaining_balance != null ? Math.max(0, debt.remaining_balance - amount) : null;
  db.prepare("UPDATE finance_debts SET remaining_balance = ?, closed = ? WHERE id = ?").run(
    nextBalance,
    nextBalance === 0 ? 1 : 0,
    debtId
  );

  revalidatePath("/finance");
  const txRow = db.prepare("SELECT * FROM finance_transactions WHERE id = ?").get(Number(result.lastInsertRowid)) as FinanceTransaction;
  const debtRow = db.prepare("SELECT * FROM finance_debts WHERE id = ?").get(debtId) as RawDebtRow;
  return {
    transaction: { ...txRow },
    debt: { ...debtRow, track_balance: !!debtRow.track_balance, closed: !!debtRow.closed },
  };
}

/** Пополнение цели накопления (подушка безопасности) — тоже учитывается как расход в общем балансе. */
export async function addGoalContributionAction(goalId: number, amount: number): Promise<FinanceTransaction> {
  const db = getDb();
  const now = nowIso();
  const goal = db.prepare("SELECT * FROM finance_goals WHERE id = ?").get(goalId) as FinanceGoal;

  const result = db
    .prepare(
      `INSERT INTO finance_transactions (type, amount, category, description, tx_date, goal_id, created_at)
       VALUES ('expense', :amount, 'Подушка', :description, :tx_date, :goal_id, :created_at)`
    )
    .run({ amount, description: goal.name, tx_date: now.slice(0, 10), goal_id: goalId, created_at: now });

  revalidatePath("/finance");
  const row = db.prepare("SELECT * FROM finance_transactions WHERE id = ?").get(Number(result.lastInsertRowid)) as FinanceTransaction;
  return { ...row };
}
