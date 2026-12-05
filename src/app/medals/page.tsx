import type { Metadata } from "next";
import { COLLEGES } from "@/data/colleges";
import type { Medal } from "@/lib/appwrite/ids";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = { title: "Medal table" };

const MEDAL_HEAD: { medal: Medal; label: string; short: string; className: string }[] = [
  { medal: "gold", label: "Gold", short: "G", className: "bg-medal-gold" },
  { medal: "silver", label: "Silver", short: "S", className: "bg-medal-silver" },
  { medal: "bronze", label: "Bronze", short: "B", className: "bg-medal-bronze" },
];

/**
 * Olympics-style public medal table: sorted by gold, then silver, then bronze.
 * Shows only colleges and medal counts. Never participant gender or contacts.
 * TODO: count published rows from `results` (public read only once published).
 */
export default function MedalsPage() {
  const rows = COLLEGES.map((c) => ({ ...c, gold: 0, silver: 0, bronze: 0 })).sort(
    (a, b) => b.gold - a.gold || b.silver - a.silver || b.bronze - a.bronze || a.name.localeCompare(b.name),
  );
  return (
    <div>
      <PageTitle title="Medal table" intro="Standings update as the committee publishes results." />
      <div className="border-line-dark rounded-3 overflow-x-auto border">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Medals by college</caption>
          <thead className="bg-charcoal-2">
            <tr>
              <th scope="col" className="p-2 sm:p-3">
                Rank
              </th>
              <th scope="col" className="p-2 sm:p-3">
                College
              </th>
              {MEDAL_HEAD.map((m) => (
                <th key={m.medal} scope="col" className="p-2 text-center sm:p-3">
                  <span
                    className={`${m.className} text-ink rounded-1 text-caption inline-block px-2 py-1 font-bold uppercase`}
                  >
                    <abbr title={m.label} className="no-underline sm:hidden">
                      {m.short}
                    </abbr>
                    <span className="hidden sm:inline">{m.label}</span>
                  </span>
                </th>
              ))}
              <th scope="col" className="p-2 text-center sm:p-3">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.slug} className="border-line-dark border-t">
                <td className="display text-title p-3">{r.gold + r.silver + r.bronze > 0 ? i + 1 : "–"}</td>
                <th scope="row" className="p-2 font-bold sm:p-3">
                  {r.name}
                </th>
                <td className="p-2 text-center sm:p-3">{r.gold}</td>
                <td className="p-2 text-center sm:p-3">{r.silver}</td>
                <td className="p-2 text-center sm:p-3">{r.bronze}</td>
                <td className="p-2 text-center font-bold sm:p-3">{r.gold + r.silver + r.bronze}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-text-3 text-caption mt-3">No results published yet.</p>
    </div>
  );
}
