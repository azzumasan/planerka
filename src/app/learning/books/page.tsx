import { getBooks } from "@/lib/queries";
import BookShelf from "@/components/BookShelf";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default function BooksPage() {
  const books = getBooks();

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="05 · Обучение"
        title="Что читать"
        subtitle="Категории подобраны под конкретные пробелы, а не для общего развития. Пропорция: примерно 70% прикладного, 30% классики."
      />
      <BookShelf initialBooks={books} />
    </div>
  );
}
