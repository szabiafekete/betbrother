import { Skeleton } from "@/components/ui/skeleton";

export function SlateSkeleton() {
  return (
    <div className="flex flex-col gap-4 md:gap-6" aria-busy="true" aria-label="Meccsek betöltése">
      <div className="grid grid-cols-2 gap-3 md:gap-4 @5xl/main:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-96 rounded-lg" />
    </div>
  );
}
