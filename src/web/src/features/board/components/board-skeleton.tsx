import { Skeleton } from "@/components/ui/skeleton"

export function BoardSkeleton() {
  return (
    <div className="grid gap-3">
      <Skeleton className="h-9 w-96 max-w-full rounded-full" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="grid w-[280px] shrink-0 gap-2 rounded-lg bg-tray p-2.5"
          >
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-20 w-full rounded-md" />
            <Skeleton className="h-20 w-full rounded-md" />
          </div>
        ))}
      </div>
    </div>
  )
}
