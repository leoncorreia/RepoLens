export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-border bg-surface-muted/40 p-6 shadow-card backdrop-blur sm:p-8">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-muted">
        {title}
      </h2>
      <div className="mt-4 text-sm leading-relaxed text-ink">{children}</div>
    </section>
  );
}

export function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-ink">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}
