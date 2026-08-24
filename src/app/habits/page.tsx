import { getHabits, getAllHabitLogs } from "@/lib/queries";
import HabitsDashboard from "@/components/HabitsDashboard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default function HabitsPage() {
  const habits = getHabits();
  const logs = getAllHabitLogs();

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="07 · Привычки"
        title="Привычки"
        subtitle="Ежедневная дисциплина вместо разовых задач — отмечай день и держи серию."
      />
      <HabitsDashboard initialHabits={habits} initialLogs={logs} />
    </div>
  );
}
