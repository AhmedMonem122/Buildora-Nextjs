import { ListSkeleton } from "@/components/shared/states";
export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10" aria-busy="true">
      <ListSkeleton rows={4} />
      <span className="sr-only" role="status">Loading…</span>
    </div>
  );
}
