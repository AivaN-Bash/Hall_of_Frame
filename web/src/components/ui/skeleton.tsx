import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-[color-mix(in_srgb,var(--hof-card)_85%,var(--hof-accent-deep))]",
        className,
      )}
      aria-hidden="true"
    />
  );
}

export function EntryGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="overflow-hidden rounded-xl border border-[var(--hof-border-subtle)] bg-[var(--hof-card)]"
        >
          <Skeleton className="aspect-[3/2] w-full rounded-none" />
          <div className="space-y-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-6 rounded-full" />
            </div>
            <Skeleton className="h-3 w-1/2" />
            <Skeleton className="h-3 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function FolderGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 justify-items-center gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="flex w-full max-w-[310px] flex-col items-center gap-4">
          <Skeleton className="h-[220px] w-full rounded-2xl" />
          <Skeleton className="h-4 w-32" />
        </div>
      ))}
    </div>
  );
}
