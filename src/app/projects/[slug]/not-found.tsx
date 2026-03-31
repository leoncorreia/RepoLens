import Link from "next/link";
import { Shell } from "@/components/Shell";

export default function NotFound() {
  return (
    <Shell>
      <div className="mx-auto max-w-lg text-center">
        <h1 className="text-2xl font-semibold text-ink">Project not found</h1>
        <p className="mt-3 text-sm text-ink-muted">
          This slug is not part of the RepoLens portfolio yet.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex rounded-xl bg-accent px-4 py-2 text-sm font-medium text-accent-foreground"
        >
          Go home
        </Link>
      </div>
    </Shell>
  );
}
