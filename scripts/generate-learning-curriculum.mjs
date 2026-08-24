// Парсит docs/learning-plan.md и генерирует src/lib/learningCurriculum.ts.
// Запуск: node scripts/generate-learning-curriculum.mjs
// Позволяет редактировать программу обучения прямо в markdown и пересобирать данные для приложения.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mdPath = path.join(__dirname, "..", "docs", "learning-plan.md");
const outPath = path.join(__dirname, "..", "src", "lib", "learningCurriculum.ts");

const md = fs.readFileSync(mdPath, "utf-8");

const dayBlocks = md.split(/\n## День (\d+) — (.+)\n/).slice(1);

const topics = [];
for (let i = 0; i < dayBlocks.length; i += 3) {
  const day = parseInt(dayBlocks[i], 10);
  const title = dayBlocks[i + 1].trim();
  const body = dayBlocks[i + 2];

  const categoryMatch = body.match(/\*\*Категория:\*\* (.+)/);
  const category = categoryMatch ? categoryMatch[1].trim() : "";

  const [beforeQuestions, afterQuestions] = body.split(/### Вопросы для закрытия дня/);

  const content = beforeQuestions
    .replace(/\*\*Категория:\*\* .+\n/, "")
    .replace(/\n---\s*$/, "")
    .trim();

  const questionsBlock = afterQuestions.split(/\n---/)[0];
  const questions = [...questionsBlock.matchAll(/^\d+\.\s+(.+)$/gm)].map((m) => m[1].trim());

  if (questions.length !== 5) {
    throw new Error(`День ${day}: найдено ${questions.length} вопросов вместо 5`);
  }

  topics.push({ day, category, title, content, questions });
}

if (topics.length !== 30) {
  throw new Error(`Найдено ${topics.length} дней вместо 30`);
}

const header = `// Автосгенерировано из docs/learning-plan.md — не редактировать вручную.
// Чтобы изменить контент, отредактируй docs/learning-plan.md и запусти:
//   node scripts/generate-learning-curriculum.mjs

export type LearningTopic = {
  day: number;
  category: string;
  title: string;
  content: string;
  questions: [string, string, string, string, string];
};

export const LEARNING_CURRICULUM: LearningTopic[] = `;

const body = JSON.stringify(topics, null, 2);

fs.writeFileSync(outPath, header + body + " as LearningTopic[];\n", "utf-8");
console.log(`Сгенерировано ${topics.length} тем -> ${path.relative(process.cwd(), outPath)}`);
