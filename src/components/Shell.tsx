import Link from "next/link";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 pb-16 pt-8 sm:px-6 lg:px-8">
      <header className="mb-12 flex items-center justify-between gap-4">
        <Link href="/" className="group flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-surface-muted text-sm font-semibold shadow-card transition group-hover:shadow-lift">
            RL
          </span>
          <span className="text-sm font-semibold tracking-tight text-ink">
            RepoLens
          </span>
        </Link>
        <nav className="flex items-center gap-4 text-sm text-ink-muted">
          <Link
            href="/projects/analytics-projects"
            className="transition hover:text-ink"
          >
            Project
          </Link>
          <a
            href="https://github.com/leoncorreia/Analytics-Projects"
            className="transition hover:text-ink"
            target="_blank"
            rel="noreferrer"
          >
            Source repo
          </a>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-16 border-t border-border pt-8 text-xs text-ink-muted">
        RepoLens surfaces repository content for recruiting conversations. AI
        answers are grounded in ingested repo text and curated metadata.
      </footer>
    </div>
  );
}
