"use client";

import { useState, useTransition } from "react";
import { BookOpen, Check, Loader2, Plus, Trash2 } from "lucide-react";
import { createBookAction, setBookStatusAction, deleteBookAction } from "@/lib/bookActions";
import { BOOK_CATEGORIES, type Book, type BookStatus } from "@/lib/types";

const STATUS_LABEL: Record<BookStatus, string> = {
  planned: "В планах",
  reading: "Читаю",
  done: "Прочитано",
};

const STATUS_COLOR: Record<BookStatus, string> = {
  planned: "var(--text-faint)",
  reading: "var(--violet)",
  done: "var(--cyan)",
};

export default function BookShelf({ initialBooks }: { initialBooks: Book[] }) {
  const [books, setBooks] = useState(initialBooks);

  const readingCount = books.filter((b) => b.status === "reading").length;
  const doneCount = books.filter((b) => b.status === "done").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-3 gap-3">
        <StatTile label="Всего в списке" value={String(books.length)} color="var(--violet)" />
        <StatTile label="Читаю сейчас" value={String(readingCount)} color="var(--amber)" />
        <StatTile label="Прочитано" value={String(doneCount)} color="var(--cyan)" />
      </div>

      <AddBookForm onAdded={(b) => setBooks((prev) => [...prev, b])} />

      {BOOK_CATEGORIES.map((category) => {
        const categoryBooks = books.filter((b) => b.category === category.name);
        return (
          <div key={category.name} className="card p-5">
            <div className="flex items-center gap-2 mb-1.5">
              <BookOpen className="h-4 w-4 text-violet" />
              <h2 className="font-display text-sm font-semibold text-text">{category.name}</h2>
            </div>
            <p className="text-xs text-text-muted leading-relaxed mb-4">{category.why}</p>

            {categoryBooks.length === 0 ? (
              <p className="text-sm text-text-faint">Пока пусто — добавь книгу в эту категорию.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {categoryBooks.map((book) => (
                  <BookRow
                    key={book.id}
                    book={book}
                    onUpdated={(b) => setBooks((prev) => prev.map((x) => (x.id === b.id ? b : x)))}
                    onDeleted={() => setBooks((prev) => prev.filter((x) => x.id !== book.id))}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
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

function BookRow({
  book,
  onUpdated,
  onDeleted,
}: {
  book: Book;
  onUpdated: (b: Book) => void;
  onDeleted: () => void;
}) {
  const [pending, startTransition] = useTransition();

  function cycleStatus() {
    const next: BookStatus = book.status === "planned" ? "reading" : book.status === "reading" ? "done" : "planned";
    startTransition(async () => {
      const updated = await setBookStatusAction(book.id, next);
      onUpdated(updated);
    });
  }

  function handleDelete() {
    startTransition(async () => {
      await deleteBookAction(book.id);
      onDeleted();
    });
  }

  return (
    <div className="flex items-center gap-3 py-2 border-b border-border-soft last:border-0">
      <button
        type="button"
        onClick={cycleStatus}
        disabled={pending}
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 transition-colors"
        style={{
          borderColor: book.status === "done" ? "var(--cyan)" : "var(--border)",
          background: book.status === "done" ? "linear-gradient(135deg, var(--violet), var(--cyan))" : "transparent",
        }}
        aria-label="Сменить статус книги"
      >
        {book.status === "done" && <Check className="h-3 w-3 text-bg" strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <p className={`text-sm truncate ${book.status === "done" ? "text-text-faint line-through" : "text-text"}`}>
          {book.title}
        </p>
        {book.author && <p className="text-xs text-text-faint truncate">{book.author}</p>}
      </div>

      <button
        type="button"
        onClick={cycleStatus}
        disabled={pending}
        className="text-[10px] font-mono uppercase border border-border-soft rounded px-2 py-1 shrink-0 hover:border-violet transition-colors"
        style={{ color: STATUS_COLOR[book.status] }}
      >
        {STATUS_LABEL[book.status]}
      </button>

      <button
        type="button"
        onClick={handleDelete}
        disabled={pending}
        className="text-text-faint hover:text-rose p-1 shrink-0"
        aria-label="Удалить книгу"
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
      </button>
    </div>
  );
}

function AddBookForm({ onAdded }: { onAdded: (b: Book) => void }) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [category, setCategory] = useState(BOOK_CATEGORIES[0].name);
  const [pending, startTransition] = useTransition();

  function handleAdd() {
    const trimmed = title.trim();
    if (!trimmed) return;
    startTransition(async () => {
      const book = await createBookAction({
        title: trimmed,
        author: author.trim() || null,
        category,
      });
      onAdded(book);
      setTitle("");
      setAuthor("");
    });
  }

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="Название книги"
          className="flex-1 min-w-[160px] rounded-lg border border-border bg-bg-elevated-2 px-3 py-2 text-sm text-text outline-none focus:border-violet"
        />
        <input
          type="text"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
          placeholder="Автор"
          className="w-36 rounded-lg border border-border bg-bg-elevated-2 px-3 py-2 text-sm text-text outline-none focus:border-violet"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-lg border border-border bg-bg-elevated-2 px-2.5 py-2 text-sm text-text outline-none focus:border-violet"
        >
          {BOOK_CATEGORIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAdd}
          disabled={pending || !title.trim()}
          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet to-cyan px-4 py-2 text-xs font-semibold text-bg disabled:opacity-50"
        >
          {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Добавить
        </button>
      </div>
    </div>
  );
}
