import { GridSkeleton } from "@/components/shared/states";
export default function Loading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8" aria-busy="true">
      <div className="mb-6 h-9 w-56 animate-pulse rounded-md bg-muted" aria-hidden />
      <GridSkeleton count={6} />
      <span className="sr-only" role="status">Loading…</span>
    </div>
  );
}
