import { getProjects } from "@/lib/queries";
import ProjectsDashboard from "@/components/ProjectsDashboard";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default function ProjectsPage() {
  const projects = getProjects();

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="06 · Проекты"
        title="Мои проекты"
        subtitle="Личные бизнес-проекты — заметки, статус и следующие шаги по каждому."
      />
      <ProjectsDashboard projects={projects} />
    </div>
  );
}
