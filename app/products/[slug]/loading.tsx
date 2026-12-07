export default function ProductDetailLoading() {
  return (
    <div className="sf-container py-8 animate-pulse">
      {/* Breadcrumb Skeleton */}
      <div className="flex items-center gap-2 mb-8">
        <div className="h-3 w-16 bg-zinc-200 dark:bg-zinc-800 rounded" />
        <div className="h-3 w-3 bg-zinc-200 dark:bg-zinc-800 rounded-full" />
        <div className="h-3 w-20 bg-zinc-200 dark:bg-zinc-800 rounded" />
        <div className="h-3 w-3 bg-zinc-200 dark:bg-zinc-800 rounded-full" />
        <div className="h-3 w-36 bg-zinc-200 dark:bg-zinc-800 rounded" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Gallery Skeleton */}
        <div className="lg:col-span-7 space-y-4">
          <div className="w-full aspect-[3/4] bg-zinc-200 dark:bg-zinc-800 rounded-xl" />
          <div className="flex gap-3">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="w-20 h-24 bg-zinc-200 dark:bg-zinc-800 rounded-lg flex-shrink-0"
              />
            ))}
          </div>
        </div>

        {/* Right Details Skeleton */}
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <div className="h-3 w-24 bg-amber-200 dark:bg-amber-950/60 rounded" />
            <div className="h-8 w-3/4 bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="h-4 w-1/3 bg-zinc-200 dark:bg-zinc-800 rounded" />
          </div>

          {/* Price Skeleton */}
          <div className="flex items-baseline gap-3 pt-2">
            <div className="h-8 w-28 bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="h-5 w-20 bg-zinc-200 dark:bg-zinc-800 rounded" />
          </div>

          {/* Color Selector Skeleton */}
          <div className="space-y-2 pt-2">
            <div className="h-3 w-28 bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="flex gap-3">
              {[1, 2, 3, 4].map((i) => (
                <div
                  key={i}
                  className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-zinc-800"
                />
              ))}
            </div>
          </div>

          {/* Size Selector Skeleton */}
          <div className="space-y-2 pt-2">
            <div className="h-3 w-24 bg-zinc-200 dark:bg-zinc-800 rounded" />
            <div className="flex gap-2">
              {["S", "M", "L", "XL", "2XL"].map((s) => (
                <div
                  key={s}
                  className="w-12 h-10 rounded-md bg-zinc-200 dark:bg-zinc-800"
                />
              ))}
            </div>
          </div>

          {/* Quantity & CTA Skeleton */}
          <div className="space-y-3 pt-4">
            <div className="h-12 w-full bg-zinc-200 dark:bg-zinc-800 rounded-md" />
            <div className="h-12 w-full bg-amber-200 dark:bg-amber-950/50 rounded-md" />
          </div>

          {/* Trust box skeleton */}
          <div className="h-28 w-full bg-zinc-100 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800" />
        </div>
      </div>
    </div>
  );
}

