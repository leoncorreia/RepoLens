import { Shell } from "@/components/Shell";
import { ProjectCard } from "@/components/ProjectCard";
import { PROJECT_LIST } from "@/data/projects";

export default function HomePage() {
  const project = PROJECT_LIST[0];

  return (
    <Shell>
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex rounded-full border border-border bg-surface-muted px-3 py-1 text-xs text-ink-muted">
          Recruiter-ready GitHub storytelling
        </span>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-ink-muted">
          Portfolio intelligence
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
          RepoLens
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-ink-muted">
          A recruiter-friendly view of GitHub work: crisp project storytelling,
          architecture context, and a grounded AI assistant that cites what it
          knows from the repository.
        </p>
      </div>

      <div className="mx-auto mt-14 max-w-3xl">
        <ProjectCard project={project} />
      </div>
    </Shell>
  );
}
