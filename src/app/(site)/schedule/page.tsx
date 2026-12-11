import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { publicConfig } from "@/config/env";
import { PHOTO_COURT } from "@/data/placeholders";
import { VisibilityBar } from "@/components/VisibilityBar";
import { SlashLoader } from "@/components/SlashLoader";
import { Timeline } from "@/components/screens/Timeline";

export const metadata: Metadata = { title: "Schedule" };

export default function SchedulePage() {
  return (
    <div className="relative">
      <div className="bg-photo" aria-hidden>
        {/* PLACEHOLDER PHOTO: replace with real fest photo */}
        <Image src={PHOTO_COURT.src} alt="" fill sizes="100vw" />
      </div>
      <div className="lift">
        <div className="flex items-center justify-between pt-2 pb-3.5">
          <h1 className="it" style={{ fontSize: 40, lineHeight: 1 }}>
            Schedule
          </h1>
          {publicConfig.dev.fixtures ? <span className="tag">Sample</span> : null}
        </div>
        <VisibilityBar page="timeline" />
        <Suspense fallback={<SlashLoader label="Loading schedule" />}>
          <Timeline />
        </Suspense>
      </div>
    </div>
  );
}
