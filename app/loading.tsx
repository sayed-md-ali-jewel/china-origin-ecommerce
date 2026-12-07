export default function GlobalLoading() {
  return (
    <div className="sf-container py-8 space-y-12 animate-pulse">
      {/* Top Banner Skeleton */}
      <div className="h-64 sm:h-96 w-full bg-zinc-200 dark:bg-zinc-800 rounded-2xl" />

      {/* Trust Badges Strip Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 py-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="w-10 h-10 bg-zinc-200 dark:bg-zinc-800 rounded-lg flex-shrink-0" />
            <div className="space-y-1.5 flex-1">
              <div className="h-3 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
              <div className="h-2.5 w-1/2 bg-zinc-100 dark:bg-zinc-900 rounded" />
            </div>
          </div>
        ))}
      </div>

      {/* Grid of Product Skeletons */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div className="h-6 w-48 bg-zinc-200 dark:bg-zinc-800 rounded" />
          <div className="h-4 w-24 bg-zinc-200 dark:bg-zinc-800 rounded" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <div key={i} className="space-y-3">
              <div className="w-full aspect-[3/4] bg-zinc-200 dark:bg-zinc-800 rounded-xl" />
              <div className="h-4 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
              <div className="h-3 w-1/2 bg-zinc-100 dark:bg-zinc-900 rounded" />
              <div className="h-4 w-1/3 bg-zinc-200 dark:bg-zinc-800 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
