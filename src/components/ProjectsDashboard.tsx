"use client";

import { useState, useTransition } from "react";
import { Briefcase, Check, Loader2 } from "lucide-react";
import { saveProjectNotesAction } from "@/lib/projectActions";
import type { Project } from "@/lib/types";

export default function ProjectsDashboard({ projects }: { projects: Project[] }) {
  const [items, setItems] = useState(projects);
  const [activeId, setActiveId] = useState(projects[0]?.id);

  const active = items.find((p) => p.id === activeId);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {items.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setActiveId(p.id)}
            className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
              p.id === activeId
                ? "border-violet bg-violet-soft text-text"
                : "border-border text-text-muted hover:border-border-soft hover:text-text"
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {active && (
        <ProjectPanel
          key={active.id}
          project={active}
          onSaved={(p) => setItems((prev) => prev.map((x) => (x.id === p.id ? p : x)))}
        />
      )}
    </div>
  );
}

function ProjectPanel({ project, onSaved }: { project: Project; onSaved: (p: Project) => void }) {
  const [notes, setNotes] = useState(project.notes ?? "");
  const [pending, startTransition] = useTransition();
  const [savedAt, setSavedAt] = useState<string | null>(project.updated_at);

  function handleSave() {
    startTransition(async () => {
      const p = await saveProjectNotesAction(project.id, notes);
      onSaved(p);
      setSavedAt(p.updated_at);
    });
  }

  return (
    <div className="card p-5 md:p-6">
      <div className="flex items-center gap-2 mb-4">
        <Briefcase className="h-4 w-4 text-violet" />
        <h2 className="font-display text-lg font-semibold text-text">{project.name}</h2>
      </div>

      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Заметки по проекту: идея, статус, следующие шаги..."
        rows={14}
        className="w-full rounded-lg border border-border bg-bg-elevated-2 px-3 py-2.5 text-sm text-text outline-none focus:border-violet resize-y leading-relaxed"
      />

      <div className="flex items-center gap-3 mt-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={pending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet to-cyan px-4 py-2 text-xs font-semibold text-bg disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
          Сохранить
        </button>
        {savedAt && (
          <span className="text-xs text-text-faint font-mono">
            обновлено · {new Date(savedAt).toLocaleString("ru-RU")}
          </span>
        )}
      </div>
    </div>
  );
}
