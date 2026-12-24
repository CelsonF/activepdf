import { Skeleton } from "@/components/ui/skeleton";

/** Página de PDF em carregamento. Fica por cima do canvas, nunca no lugar dele. */
export function PdfSkeleton() {
  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden bg-card p-8">
      <Skeleton className="h-8 w-3/4 rounded-lg" />
      <div className="mt-4 space-y-3">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-5/6 rounded-md" />
        <Skeleton className="h-4 w-4/6 rounded-md" />
      </div>
      <div className="mt-6 space-y-3">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-5/6 rounded-md" />
        <Skeleton className="h-4 w-3/4 rounded-md" />
        <Skeleton className="h-4 w-2/3 rounded-md" />
      </div>
      <div className="mt-6 flex gap-3">
        <Skeleton className="h-24 w-1/2 rounded-lg" />
        <Skeleton className="h-24 w-1/2 rounded-lg" />
      </div>
      <div className="mt-4 space-y-3">
        <Skeleton className="h-4 w-full rounded-md" />
        <Skeleton className="h-4 w-5/6 rounded-md" />
        <Skeleton className="h-4 w-4/6 rounded-md" />
      </div>
    </div>
  );
}
