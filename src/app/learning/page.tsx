import Link from "next/link";
import { BookOpen } from "lucide-react";
import { getLearningProgress } from "@/lib/queries";
import { LEARNING_CURRICULUM } from "@/lib/learningCurriculum";
import LearningDashboard from "@/components/LearningDashboard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default function LearningPage() {
  const progress = getLearningProgress();
  const completedDays = new Set(progress.map((p) => p.day));
  const firstUnfinished = LEARNING_CURRICULUM.find((t) => !completedDays.has(t.day));
  const currentDay = firstUnfinished?.day ?? 30;

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="05 · Обучение"
        title="30 дней: аналитика, продакт и рост"
        subtitle="Одна тема в день — бизнес-аналитика, продакт-менеджмент, продвижение бизнеса. Закрывай день, отвечая на 5 вопросов своими словами."
        action={
          <Link
            href="/learning/books"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-text-muted hover:border-violet hover:text-text transition-colors"
          >
            <BookOpen className="h-4 w-4 text-violet" />
            Что читать
          </Link>
        }
      />
      <LearningDashboard topics={LEARNING_CURRICULUM} initialProgress={progress} currentDay={currentDay} />
    </div>
  );
}
