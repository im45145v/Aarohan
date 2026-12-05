import type { Metadata } from "next";
import { Suspense } from "react";
import { PageTitle } from "@/components/PageTitle";
import { RibbonLoader } from "@/components/Ribbon";
import { Timeline } from "@/components/screens/Timeline";

export const metadata: Metadata = { title: "Schedule" };

export default function SchedulePage() {
  return (
    <div>
      <PageTitle title="Schedule" />
      <Suspense fallback={<RibbonLoader label="Loading schedule" />}>
        <Timeline />
      </Suspense>
    </div>
  );
}
