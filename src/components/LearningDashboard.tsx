"use client";

import { useMemo, useState, useTransition } from "react";
import ReactMarkdown from "react-markdown";
import { Check, GraduationCap, Loader2, RotateCcw } from "lucide-react";
import { saveLearningAnswersAction, resetLearningDayAction } from "@/lib/learningActions";
import type { LearningTopic } from "@/lib/learningCurriculum";
import type { LearningProgress } from "@/lib/types";

const CATEGORY_COLOR: Record<string, string> = {
  "Бизнес-аналитика": "var(--violet)",
  "Продакт-менеджмент": "var(--cyan)",
  "Продвижение и рост бизнеса": "var(--rose)",
};

export default function LearningDashboard({
  topics,
  initialProgress,
  currentDay,
}: {
  topics: LearningTopic[];
  initialProgress: LearningProgress[];
  currentDay: number;
}) {
  const [progress, setProgress] = useState(initialProgress);
  const [selectedDay, setSelectedDay] = useState(currentDay);

  const progressByDay = useMemo(() => {
    const map = new Map<number, LearningProgress>();
    for (const p of progress) map.set(p.day, p);
    return map;
  }, [progress]);

  const completedCount = progress.length;
  const topic = topics.find((t) => t.day === selectedDay)!;
  const saved = progressByDay.get(selectedDay);

  return (
    <div className="flex flex-col gap-6">
      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-violet" />
            <h2 className="font-display text-sm font-semibold text-text-muted">Прогресс курса</h2>
          </div>
          <span className="font-mono text-sm text-text">
            {completedCount} <span className="text-text-faint">/ 30 дней</span>
          </span>
        </div>
        <div className="h-2 rounded-full bg-bg-elevated-2 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-violet to-cyan transition-all"
            style={{ width: `${(completedCount / 30) * 100}%` }}
          />
        </div>

        <div className="grid grid-cols-6 sm:grid-cols-10 gap-1.5 mt-4">
          {topics.map((t) => {
            const done = progressByDay.has(t.day);
            const isSelected = t.day === selectedDay;
            return (
              <button
                key={t.day}
                type="button"
                onClick={() => setSelectedDay(t.day)}
                title={t.title}
                className={`aspect-square rounded-lg flex items-center justify-center text-xs font-mono transition-colors ${
                  isSelected
                    ? "border border-violet bg-violet-soft text-text"
                    : done
                      ? "text-bg"
                      : "border border-border-soft text-text-faint hover:text-text hover:border-border"
                }`}
                style={
                  done && !isSelected
                    ? { background: CATEGORY_COLOR[t.category] ?? "var(--violet)" }
                    : undefined
                }
              >
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : t.day}
              </button>
            );
          })}
        </div>
      </div>

      <TopicPanel
        key={topic.day}
        topic={topic}
        saved={saved}
        onSaved={(p) => setProgress((prev) => [...prev.filter((x) => x.day !== p.day), p])}
        onReset={(day) => setProgress((prev) => prev.filter((x) => x.day !== day))}
      />
    </div>
  );
}

function TopicPanel({
  topic,
  saved,
  onSaved,
  onReset,
}: {
  topic: LearningTopic;
  saved: LearningProgress | undefined;
  onSaved: (p: LearningProgress) => void;
  onReset: (day: number) => void;
}) {
  const [answers, setAnswers] = useState<string[]>(saved?.answers ?? ["", "", "", "", ""]);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const done = !!saved;

  function updateAnswer(i: number, value: string) {
    setAnswers((prev) => prev.map((a, idx) => (idx === i ? value : a)));
  }

  function handleSubmit() {
    setError(null);
    startTransition(async () => {
      try {
        const p = await saveLearningAnswersAction(topic.day, answers);
        onSaved(p);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Не удалось сохранить");
      }
    });
  }

  function handleReset() {
    startTransition(async () => {
      await resetLearningDayAction(topic.day);
      onReset(topic.day);
    });
  }

  return (
    <div className="card p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div>
          <p
            className="font-mono text-[11px] uppercase tracking-wider mb-1"
            style={{ color: CATEGORY_COLOR[topic.category] ?? "var(--violet)" }}
          >
            День {topic.day} · {topic.category}
          </p>
          <h3 className="font-display text-lg font-semibold text-text">{topic.title}</h3>
        </div>
        {done && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-soft px-3 py-1 text-xs font-medium text-text">
            <Check className="h-3.5 w-3.5 text-cyan" strokeWidth={3} />
            Пройдено
          </span>
        )}
      </div>

      <div className="prose-content text-sm text-text-muted leading-relaxed mb-6">
        <ReactMarkdown>{topic.content}</ReactMarkdown>
      </div>

      <div className="border-t border-border-soft pt-5">
        <h4 className="text-sm font-semibold text-text mb-3">Вопросы для закрытия дня</h4>
        <div className="flex flex-col gap-4">
          {topic.questions.map((q, i) => (
            <div key={i}>
              <p className="text-sm text-text-muted mb-1.5">
                <span className="text-violet font-mono mr-1">{i + 1}.</span>
                {q}
              </p>
              <textarea
                value={answers[i]}
                onChange={(e) => updateAnswer(i, e.target.value)}
                rows={2}
                placeholder="Твой ответ своими словами..."
                className="w-full rounded-lg border border-border bg-bg-elevated-2 px-3 py-2 text-sm text-text outline-none focus:border-violet resize-y"
              />
            </div>
          ))}
        </div>

        {error && <p className="text-xs text-rose mt-3">{error}</p>}

        <div className="flex items-center gap-3 mt-4">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet to-cyan px-4 py-2 text-xs font-semibold text-bg disabled:opacity-50"
          >
            {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
            {done ? "Обновить ответы" : "Завершить день"}
          </button>
          {done && (
            <button
              type="button"
              onClick={handleReset}
              disabled={pending}
              className="inline-flex items-center gap-1.5 text-xs text-text-faint hover:text-rose"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Сбросить день
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
