"use client";

import { useMemo, useState, useTransition } from "react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import {
  AlertTriangle,
  Check,
  Gauge,
  Landmark,
  LineChart,
  Loader2,
  PiggyBank,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import {
  addTransactionAction,
  deleteTransactionAction,
  payDebtScheduledAction,
  payDebtExtraAction,
  addGoalContributionAction,
} from "@/lib/financeActions";
import {
  monthKey,
  filterByMonth,
  sumByType,
  spendByCategory,
  isDebtDueThisMonth,
  goalProgress,
  daysLeftInMonth,
  dailyPace,
  lastMonths,
  buildMonthlySeries,
} from "@/lib/financeAnalytics";
import {
  FINANCE_EXPENSE_CATEGORIES,
  FINANCE_INCOME_CATEGORIES,
  type FinanceBudget,
  type FinanceDebt,
  type FinanceGoal,
  type FinanceTransaction,
  type FinanceTxType,
} from "@/lib/types";

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function formatTenge(n: number): string {
  return Math.round(n).toLocaleString("ru-RU") + " ₸";
}

export default function FinanceDashboard({
  initialTransactions,
  debts,
  goals,
  budgets,
}: {
  initialTransactions: FinanceTransaction[];
  debts: FinanceDebt[];
  goals: FinanceGoal[];
  budgets: FinanceBudget[];
}) {
  const [transactions, setTransactions] = useState(initialTransactions);
  const [debtList, setDebtList] = useState(debts);
  const today = useMemo(() => todayIso(), []);
  const month = monthKey(today);

  const monthTx = useMemo(() => filterByMonth(transactions, month), [transactions, month]);
  const incomeMonth = useMemo(() => sumByType(monthTx, "income"), [monthTx]);
  const expenseMonth = useMemo(() => sumByType(monthTx, "expense"), [monthTx]);
  const balance = useMemo(
    () => sumByType(transactions, "income") - sumByType(transactions, "expense"),
    [transactions]
  );
  const categorySpend = useMemo(() => spendByCategory(monthTx), [monthTx]);

  const daysLeft = useMemo(() => daysLeftInMonth(today), [today]);
  const freeThisMonth = incomeMonth - expenseMonth;
  const pacePerDay = useMemo(() => dailyPace(freeThisMonth, daysLeft), [freeThisMonth, daysLeft]);

  const monthlySeries = useMemo(
    () => buildMonthlySeries(transactions, debtList, goals[0]?.id, lastMonths(today, 6)),
    [transactions, debtList, goals, today]
  );

  const dueDebts = useMemo(
    () => debtList.filter((d) => isDebtDueThisMonth(d, transactions, today)),
    [debtList, transactions, today]
  );

  function upsertTx(tx: FinanceTransaction) {
    setTransactions((prev) => [tx, ...prev.filter((t) => t.id !== tx.id)]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        <StatTile label="Баланс" value={formatTenge(balance)} color="var(--violet)" />
        <StatTile label="Доход за месяц" value={formatTenge(incomeMonth)} color="var(--cyan)" />
        <StatTile label="Расход за месяц" value={formatTenge(expenseMonth)} color="var(--rose)" />
      </div>

      <PaceCard free={freeThisMonth} daysLeft={daysLeft} perDay={pacePerDay} />

      <MonthlyTrendChart series={monthlySeries} hasGoal={goals.length > 0} />

      {dueDebts.length > 0 && (
        <div className="flex flex-col gap-2">
          {dueDebts.map((d) => (
            <DueDebtBanner
              key={d.id}
              debt={d}
              onConfirmed={(tx, updatedDebt) => {
                upsertTx(tx);
                setDebtList((prev) => prev.map((x) => (x.id === updatedDebt.id ? updatedDebt : x)));
              }}
            />
          ))}
        </div>
      )}

      <DebtsSection
        debts={debtList}
        onExtraPaid={(d) => setDebtList((prev) => prev.map((x) => (x.id === d.id ? d : x)))}
        onTxAdded={upsertTx}
      />

      {goals.length > 0 && (
        <div className="flex flex-col gap-3">
          {goals.map((g) => (
            <GoalCard key={g.id} goal={g} progress={goalProgress(transactions, g.id)} onContributed={upsertTx} />
          ))}
        </div>
      )}

      {budgets.length > 0 && <BudgetSection budgets={budgets} spend={categorySpend} daysLeft={daysLeft} />}

      <TransactionForm onAdded={upsertTx} today={today} />

      <TransactionList
        transactions={monthTx}
        onDeleted={(id) => setTransactions((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}

function StatTile({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="card p-4 flex flex-col gap-1.5">
      <span className="text-xs text-text-muted">{label}</span>
      <span className="font-display text-xl font-semibold font-mono" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

function PaceCard({ free, daysLeft, perDay }: { free: number; daysLeft: number; perDay: number }) {
  const overspent = free < 0;
  return (
    <div className="card p-5 flex items-center gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-soft">
        <Gauge className="h-5 w-5" style={{ color: overspent ? "var(--rose)" : "var(--violet)" }} />
      </span>
      <div className="flex-1 min-w-0">
        {overspent ? (
          <p className="text-sm text-text">
            В этом месяце уже потрачено на <span className="font-mono text-rose font-semibold">{formatTenge(-free)}</span>{" "}
            больше дохода.
          </p>
        ) : (
          <p className="text-sm text-text">
            Свободно <span className="font-mono text-cyan font-semibold">{formatTenge(free)}</span> на{" "}
            {daysLeft} {daysLeft === 1 ? "день" : "дней"} — можно тратить до{" "}
            <span className="font-mono text-violet font-semibold">{formatTenge(perDay)}/день</span>, не уходя в минус.
          </p>
        )}
      </div>
    </div>
  );
}

const trendTooltipStyle = {
  background: "#12151e",
  border: "1px solid #232838",
  borderRadius: 10,
  fontSize: 12,
  color: "#eef0f8",
};

function MonthlyTrendChart({
  series,
  hasGoal,
}: {
  series: { month: string; label: string; income: number; expense: number; debtRemaining: number; goalSaved: number }[];
  hasGoal: boolean;
}) {
  const hasAnyDebtData = series.some((p) => p.debtRemaining > 0);
  if (!hasAnyDebtData && !hasGoal) return null;

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center gap-2 mb-4">
        <LineChart className="h-4 w-4 text-violet" />
        <h2 className="font-display text-sm font-semibold text-text-muted">Прогресс по месяцам</h2>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={series} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="fillDebt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f8567e" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#f8567e" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="fillGoal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34e0c4" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#34e0c4" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1a1e2a" vertical={false} />
          <XAxis dataKey="label" tick={{ fill: "#565d75", fontSize: 11 }} axisLine={{ stroke: "#232838" }} tickLine={false} />
          <YAxis tick={{ fill: "#565d75", fontSize: 11 }} axisLine={false} tickLine={false} width={44} />
          <Tooltip
            contentStyle={trendTooltipStyle}
            labelStyle={{ color: "#8b92aa" }}
            formatter={(value, name) => [formatTenge(Number(value)), name]}
          />
          <Area
            type="monotone"
            dataKey="debtRemaining"
            name="Остаток долга"
            stroke="#f8567e"
            strokeWidth={2}
            fill="url(#fillDebt)"
          />
          {hasGoal && (
            <Area
              type="monotone"
              dataKey="goalSaved"
              name="Подушка"
              stroke="#34e0c4"
              strokeWidth={2}
              fill="url(#fillGoal)"
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function DueDebtBanner({
  debt,
  onConfirmed,
}: {
  debt: FinanceDebt;
  onConfirmed: (tx: FinanceTransaction, debt: FinanceDebt) => void;
}) {
  const [pending, startTransition] = useTransition();

  function handleConfirm() {
    startTransition(async () => {
      const { transaction, debt: updatedDebt } = await payDebtScheduledAction(debt.id, todayIso());
      onConfirmed(transaction, updatedDebt);
    });
  }

  return (
    <div className="flex items-center gap-3 rounded-xl border border-amber/40 bg-amber-soft px-4 py-3">
      <AlertTriangle className="h-4 w-4 text-amber shrink-0" />
      <p className="text-sm text-text flex-1">
        Ожидает подтверждения: <span className="font-medium">{debt.name}</span> ·{" "}
        <span className="font-mono">{formatTenge(debt.monthly_payment)}</span>
      </p>
      <button
        type="button"
        onClick={handleConfirm}
        disabled={pending}
        className="inline-flex items-center gap-1.5 rounded-lg bg-amber px-3 py-1.5 text-xs font-semibold text-bg disabled:opacity-50 shrink-0"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
        Подтвердить
      </button>
    </div>
  );
}

function DebtsSection({
  debts,
  onExtraPaid,
  onTxAdded,
}: {
  debts: FinanceDebt[];
  onExtraPaid: (d: FinanceDebt) => void;
  onTxAdded: (tx: FinanceTransaction) => void;
}) {
  if (debts.length === 0) return null;

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Landmark className="h-4 w-4 text-violet" />
        <h2 className="font-display text-sm font-semibold text-text-muted">Кредиты</h2>
      </div>
      <div className="flex flex-col gap-4">
        {debts.map((d) => (
          <DebtRow key={d.id} debt={d} onExtraPaid={onExtraPaid} onTxAdded={onTxAdded} />
        ))}
      </div>
    </div>
  );
}

function DebtRow({
  debt,
  onExtraPaid,
  onTxAdded,
}: {
  debt: FinanceDebt;
  onExtraPaid: (d: FinanceDebt) => void;
  onTxAdded: (tx: FinanceTransaction) => void;
}) {
  const [extraAmount, setExtraAmount] = useState("");
  const [pending, startTransition] = useTransition();

  function handleExtraPay() {
    const amount = parseFloat(extraAmount);
    if (!amount || amount <= 0) return;
    startTransition(async () => {
      const { transaction, debt: updatedDebt } = await payDebtExtraAction(debt.id, amount);
      onExtraPaid(updatedDebt);
      onTxAdded(transaction);
      setExtraAmount("");
    });
  }

  return (
    <div className={`rounded-lg border border-border-soft p-3.5 ${debt.closed ? "opacity-50" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <p className="text-sm font-medium text-text">
            {debt.name} {debt.closed && <span className="text-cyan text-xs">· закрыт</span>}
          </p>
          <p className="text-xs text-text-faint font-mono">
            {formatTenge(debt.monthly_payment)}/мес · до {new Date(debt.end_date).toLocaleDateString("ru-RU")}
          </p>
        </div>
        {debt.track_balance && debt.remaining_balance != null && (
          <span className="font-mono text-sm text-text-muted">остаток {formatTenge(debt.remaining_balance)}</span>
        )}
      </div>

      {!debt.closed && (
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={extraAmount}
            onChange={(e) => setExtraAmount(e.target.value)}
            placeholder="досрочный платёж, ₸"
            className="w-40 rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-1.5 text-xs text-text outline-none focus:border-violet"
          />
          <button
            type="button"
            onClick={handleExtraPay}
            disabled={pending || !extraAmount}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-text-muted hover:border-violet hover:text-text disabled:opacity-50"
          >
            {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : "Внести"}
          </button>
        </div>
      )}
    </div>
  );
}

function GoalCard({
  goal,
  progress,
  onContributed,
}: {
  goal: FinanceGoal;
  progress: number;
  onContributed: (tx: FinanceTransaction) => void;
}) {
  const [amount, setAmount] = useState("");
  const [pending, startTransition] = useTransition();
  const pct = Math.max(0, Math.min(100, (progress / goal.target_amount) * 100));

  function handleAdd() {
    const value = parseFloat(amount);
    if (!value || value <= 0) return;
    startTransition(async () => {
      const tx = await addGoalContributionAction(goal.id, value);
      onContributed(tx);
      setAmount("");
    });
  }

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <PiggyBank className="h-4 w-4 text-cyan" />
          <h2 className="font-display text-sm font-semibold text-text">{goal.name}</h2>
        </div>
        <span className="font-mono text-sm text-text-muted">
          {formatTenge(progress)} <span className="text-text-faint">/ {formatTenge(goal.target_amount)}</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-bg-elevated-2 overflow-hidden mb-3">
        <div className="h-full rounded-full bg-gradient-to-r from-cyan to-violet" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="пополнить, ₸"
          className="w-40 rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-1.5 text-xs text-text outline-none focus:border-violet"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={pending || !amount}
          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-text-muted hover:border-violet hover:text-text disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3 w-3 animate-spin" /> : "Пополнить"}
        </button>
      </div>
    </div>
  );
}

function BudgetSection({
  budgets,
  spend,
  daysLeft,
}: {
  budgets: FinanceBudget[];
  spend: Record<string, number>;
  daysLeft: number;
}) {
  return (
    <div className="card p-5">
      <h2 className="font-display text-sm font-semibold text-text-muted mb-4">Бюджет по категориям — этот месяц</h2>
      <div className="flex flex-col gap-3">
        {budgets.map((b) => {
          const spent = spend[b.category] ?? 0;
          const remaining = b.monthly_limit - spent;
          const pct = Math.min(100, (spent / b.monthly_limit) * 100);
          const over = spent > b.monthly_limit;
          return (
            <div key={b.category}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-text">{b.category}</span>
                <span className={`font-mono ${over ? "text-rose" : "text-text-muted"}`}>
                  {formatTenge(spent)} / {formatTenge(b.monthly_limit)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-bg-elevated-2 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pct}%`, background: over ? "var(--rose)" : "var(--cyan)" }}
                />
              </div>
              <p className="text-[11px] text-text-faint mt-1">
                {over
                  ? `превышено на ${formatTenge(spent - b.monthly_limit)}`
                  : `${formatTenge(dailyPace(remaining, daysLeft))}/день на оставшиеся ${daysLeft} дн.`}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TransactionForm({ onAdded, today }: { onAdded: (tx: FinanceTransaction) => void; today: string }) {
  const [type, setType] = useState<FinanceTxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string>(FINANCE_EXPENSE_CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(today);
  const [pending, startTransition] = useTransition();

  const categories = type === "expense" ? FINANCE_EXPENSE_CATEGORIES : FINANCE_INCOME_CATEGORIES;

  function handleTypeChange(next: FinanceTxType) {
    setType(next);
    setCategory(next === "expense" ? FINANCE_EXPENSE_CATEGORIES[0] : FINANCE_INCOME_CATEGORIES[0]);
  }

  function handleAdd() {
    const value = parseFloat(amount);
    if (!value || value <= 0) return;
    startTransition(async () => {
      const tx = await addTransactionAction({
        type,
        amount: value,
        category,
        description: description.trim() || null,
        tx_date: date,
      });
      onAdded(tx);
      setAmount("");
      setDescription("");
    });
  }

  return (
    <div className="card p-5">
      <div className="flex items-center gap-2 mb-4">
        <Wallet className="h-4 w-4 text-violet" />
        <h2 className="font-display text-sm font-semibold text-text-muted">Добавить операцию</h2>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg border border-border overflow-hidden text-xs shrink-0">
          <button
            type="button"
            onClick={() => handleTypeChange("expense")}
            className={`px-3 py-2 font-medium transition-colors ${type === "expense" ? "bg-rose-soft text-text" : "text-text-muted hover:text-text"}`}
          >
            Расход
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange("income")}
            className={`px-3 py-2 font-medium border-l border-border transition-colors ${type === "income" ? "bg-cyan-soft text-text" : "text-text-muted hover:text-text"}`}
          >
            Доход
          </button>
        </div>
        <input
          type="number"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="сумма, ₸"
          className="w-32 rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-2 text-sm text-text outline-none focus:border-violet"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-2 text-sm text-text outline-none focus:border-violet"
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="описание (необязательно)"
          className="flex-1 min-w-[140px] rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-2 text-sm text-text outline-none focus:border-violet"
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-2 text-sm text-text outline-none focus:border-violet"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={pending || !amount}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet to-cyan px-4 py-2 text-xs font-semibold text-bg disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Добавить
        </button>
      </div>
    </div>
  );
}

function TransactionList({
  transactions,
  onDeleted,
}: {
  transactions: FinanceTransaction[];
  onDeleted: (id: number) => void;
}) {
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [, startTransition] = useTransition();

  function handleDelete(id: number) {
    setPendingId(id);
    startTransition(async () => {
      await deleteTransactionAction(id);
      onDeleted(id);
      setPendingId(null);
    });
  }

  return (
    <div className="card p-5">
      <h2 className="font-display text-sm font-semibold text-text-muted mb-3">Операции за месяц</h2>
      {transactions.length === 0 ? (
        <p className="text-sm text-text-faint">Пока нет операций в этом месяце.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {transactions.map((t) => (
            <div key={t.id} className="flex items-center gap-3 py-1.5 border-b border-border-soft last:border-0">
              <span className="text-xs font-mono text-text-faint w-20 shrink-0">
                {new Date(t.tx_date).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" })}
              </span>
              <span className="text-sm text-text flex-1 min-w-0 truncate">
                {t.description || t.category || "—"}
                {t.category && <span className="text-text-faint"> · {t.category}</span>}
              </span>
              <span
                className="font-mono text-sm font-semibold shrink-0"
                style={{ color: t.type === "income" ? "var(--cyan)" : "var(--rose)" }}
              >
                {t.type === "income" ? "+" : "−"}
                {formatTenge(t.amount)}
              </span>
              <button
                type="button"
                onClick={() => handleDelete(t.id)}
                disabled={pendingId === t.id}
                className="text-text-faint hover:text-rose p-1 shrink-0"
                aria-label="Удалить операцию"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
