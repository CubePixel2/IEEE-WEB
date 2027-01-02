export default function AnalyticsLoading() {
  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="space-y-2">
        <div className="h-8 w-56 animate-pulse rounded-xl bg-muted" />
        <div className="h-4 w-80 max-w-full animate-pulse rounded-lg bg-muted/70" />
      </div>

      {/* KPI Skeletons */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="liquid-glass-card h-28 animate-pulse rounded-2xl p-5"
          />
        ))}
      </div>

      {/* Chart Skeletons */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="liquid-glass-card h-80 animate-pulse rounded-3xl lg:col-span-7" />
        <div className="liquid-glass-card h-80 animate-pulse rounded-3xl lg:col-span-5" />
      </div>

      {/* Tables & Activity Skeletons */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="liquid-glass-card h-72 animate-pulse rounded-3xl lg:col-span-6" />
        <div className="liquid-glass-card h-72 animate-pulse rounded-3xl lg:col-span-6" />
      </div>
    </div>
  );
}
