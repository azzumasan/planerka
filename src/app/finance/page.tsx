import { getFinanceTransactions, getFinanceDebts, getFinanceGoals, getFinanceBudgets } from "@/lib/queries";
import FinanceDashboard from "@/components/FinanceDashboard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default function FinancePage() {
  const transactions = getFinanceTransactions();
  const debts = getFinanceDebts();
  const goals = getFinanceGoals();
  const budgets = getFinanceBudgets();

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="08 · Финансы"
        title="Финансы"
        subtitle="Кредиты, бюджет по категориям и подушка безопасности — выйти из долгового круга и начать копить."
      />
      <FinanceDashboard initialTransactions={transactions} debts={debts} goals={goals} budgets={budgets} />
    </div>
  );
}
