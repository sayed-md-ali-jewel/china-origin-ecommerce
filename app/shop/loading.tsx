export default function ShopLoading() {
  return (
    <div className="sf-container py-8 animate-pulse">
      {/* Title & Filter Header Skeleton */}
      <div className="flex flex-col md:flex-row md:items-end justify-between pb-6 border-b border-zinc-200 dark:border-zinc-800 gap-4 mb-8">
        <div className="space-y-2">
          <div className="h-4 w-28 bg-amber-200 dark:bg-amber-950/60 rounded" />
          <div className="h-8 w-64 bg-zinc-200 dark:bg-zinc-800 rounded" />
        </div>
        <div className="flex gap-3">
          <div className="h-10 w-32 bg-zinc-200 dark:bg-zinc-800 rounded-md" />
          <div className="h-10 w-40 bg-zinc-200 dark:bg-zinc-800 rounded-md" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Left Filter Sidebar Skeleton */}
        <div className="hidden lg:block space-y-6">
          <div className="h-6 w-32 bg-zinc-200 dark:bg-zinc-800 rounded" />
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2 pt-4 border-t border-zinc-100 dark:border-zinc-800">
              <div className="h-4 w-24 bg-zinc-200 dark:bg-zinc-800 rounded" />
              <div className="space-y-1.5">
                <div className="h-3 w-36 bg-zinc-100 dark:bg-zinc-900 rounded" />
                <div className="h-3 w-28 bg-zinc-100 dark:bg-zinc-900 rounded" />
                <div className="h-3 w-32 bg-zinc-100 dark:bg-zinc-900 rounded" />
              </div>
            </div>
          ))}
        </div>

        {/* Right Products Grid Skeleton */}
        <div className="lg:col-span-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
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
    </div>
  );
}

