import { SlashLoader } from "@/components/Wordmark";

/** Branded loading skeleton shown while a route streams in. */
export default function Loading() {
  return (
    <div className="page" aria-busy="true">
      <div className="flex flex-col gap-6">
        <SlashLoader />
        <div className="skeleton h-10 w-2/3" />
        <div className="skeleton h-4 w-1/2" />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
          <div className="skeleton h-24" />
        </div>
      </div>
    </div>
  );
}
