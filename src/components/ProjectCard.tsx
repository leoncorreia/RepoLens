import Link from "next/link";
import type { ProjectMetadata } from "@/data/projects";

export function ProjectCard({ project }: { project: ProjectMetadata }) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group relative block overflow-hidden rounded-2xl border border-border bg-surface-muted/60 p-8 shadow-card backdrop-blur transition hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="pointer-events-none absolute inset-0 opacity-0 transition group-hover:opacity-100">
        <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/10 blur-3xl" />
      </div>
      <div className="relative">
        <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
          Featured project
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">
          {project.title}
        </h2>
        <p className="mt-3 max-w-prose text-sm leading-relaxed text-ink-muted">
          {project.recruiterSummary}
        </p>
        <div className="mt-6 flex flex-wrap gap-2">
          {project.techStack.slice(0, 5).map((t) => (
            <span
              key={t}
              className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-ink-muted"
            >
              {t}
            </span>
          ))}
        </div>
        <p className="mt-8 text-sm font-medium text-accent">
          View project page →
        </p>
      </div>
    </Link>
  );
}
