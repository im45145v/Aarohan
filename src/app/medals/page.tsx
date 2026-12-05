import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { MedalTable } from "@/components/screens/MedalTable";

export const metadata: Metadata = { title: "Medal table" };

export default function MedalsPage() {
  return (
    <div>
      <PageTitle title="Medal table" />
      <MedalTable />
    </div>
  );
}
