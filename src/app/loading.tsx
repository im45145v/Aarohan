import { RibbonLoader } from "@/components/Ribbon";

/** Branded loading skeleton shown while a route streams in. */
export default function Loading() {
  return (
    <div className="space-y-6" aria-busy="true">
      <RibbonLoader />
      <div className="skeleton h-10 w-2/3" />
      <div className="skeleton h-4 w-1/2" />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="skeleton h-24" />
        <div className="skeleton h-24" />
        <div className="skeleton h-24" />
      </div>
    </div>
  );
}
