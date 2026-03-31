import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectChat } from "@/components/ProjectChat";
import { Shell } from "@/components/Shell";
import { BulletList, Section } from "@/components/Section";
import { getProjectBySlug, isProjectSlug } from "@/data/projects";

export function generateStaticParams() {
  return [{ slug: "analytics-projects" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) {
    return { title: "Project · RepoLens" };
  }
  return {
    title: `${project.title} · RepoLens`,
    description: project.recruiterSummary,
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!isProjectSlug(slug)) notFound();
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  return (
    <Shell>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:items-start">
        <div className="space-y-8">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-ink-muted">
              Project
            </p>
            <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {project.title}
            </h1>
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-ink-muted">
              {project.recruiterSummary}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface-muted px-4 py-2 text-sm font-medium text-ink shadow-card transition hover:shadow-lift"
              >
                View on GitHub
                <span aria-hidden>↗</span>
              </a>
              <Link
                href="/"
                className="text-sm text-ink-muted transition hover:text-ink"
              >
                ← Back home
              </Link>
            </div>
          </div>

          <Section title="Why it matters">
            <p>{project.whyItMatters}</p>
          </Section>

          <Section title="Tech stack">
            <BulletList items={project.techStack} />
          </Section>

          <Section title="Architecture & design">
            <BulletList items={project.architecture} />
          </Section>

          <Section title="Key challenges">
            <BulletList items={project.challenges} />
          </Section>

          <Section title="Contribution & business value">
            <BulletList items={project.contributions} />
          </Section>

          <Section title="Future improvements">
            <BulletList items={project.futureImprovements} />
          </Section>
        </div>

        <div className="lg:sticky lg:top-8">
          <ProjectChat projectSlug={project.slug} />
        </div>
      </div>
    </Shell>
  );
}
