interface PlaceholderPageProps {
  title: string;
  phase: string;
  description: string;
}

export function PlaceholderPage({
  title,
  phase,
  description,
}: PlaceholderPageProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
      <span className="inline-block rounded-full bg-gold-100 px-3 py-1 text-xs font-semibold text-gold-600">
        Scheduled for {phase}
      </span>
      <h1 className="mt-3 text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">{description}</p>
    </section>
  );
}
