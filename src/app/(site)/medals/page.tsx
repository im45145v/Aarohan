import type { Metadata } from "next";
import { VisibilityBar } from "@/components/VisibilityBar";
import { MedalTable } from "@/components/screens/MedalTable";

export const metadata: Metadata = { title: "Medal table" };

export default function MedalsPage() {
  return (
    <div>
      <VisibilityBar page="medals" />
      <MedalTable />
    </div>
  );
}
