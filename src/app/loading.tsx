import { SlashLoader } from "@/components/SlashLoader";

/** Branded loading view shown while a route streams in. */
export default function Loading() {
  return (
    <div className="page grid min-h-[50vh] place-items-center" aria-busy="true">
      <SlashLoader size={180} />
    </div>
  );
}
