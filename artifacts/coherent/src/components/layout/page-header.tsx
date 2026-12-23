import type { ReactNode } from "react";

export function PageHeader({ title, description, children }: { title: string; description: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
      <div className="min-w-0">
        <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-balance">{title}</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground text-pretty">{description}</p>
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}

/** A row of counts for the right side of a page header. */
export function HeaderStats({ stats }: { stats: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="flex divide-x divide-border rounded-2xl border border-border bg-card py-3">
      {stats.map((stat) => (
        <div key={stat.label} className="flex min-w-[76px] flex-col-reverse px-4 text-center">
          <dt className="text-xs text-muted-foreground">{stat.label}</dt>
          <dd className="text-2xl font-bold leading-tight tabular-nums">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
