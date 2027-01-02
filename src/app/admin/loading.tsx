export default function AdminDashboardLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <div className="space-y-2">
        <div className="h-8 w-56 animate-pulse rounded-xl bg-muted" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-muted/70" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="liquid-glass-card h-28 animate-pulse rounded-2xl"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="liquid-glass-card h-72 animate-pulse rounded-3xl" />
        <div className="liquid-glass-card h-72 animate-pulse rounded-3xl" />
      </div>
    </div>
  );
}
