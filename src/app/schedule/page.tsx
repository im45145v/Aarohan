import type { Metadata } from "next";
import { PageTitle } from "@/components/PageTitle";
import { DayTabs } from "./DayTabs";

export const metadata: Metadata = { title: "Schedule" };

export default function SchedulePage() {
  return (
    <div>
      <PageTitle title="Schedule" intro="Three days of fixtures at Khelgaon Sports Complex, updated live." />
      <DayTabs />
    </div>
  );
}
