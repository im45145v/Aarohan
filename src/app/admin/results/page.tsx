import type { Metadata } from "next";
import { StaffStub } from "@/components/StaffStub";

export const metadata: Metadata = { title: "Results", robots: { index: false } };

export default function Page() {
  return (
    <StaffStub title="Results" next="/admin/results">
      Publish medals and mark matches live or completed.
    </StaffStub>
  );
}
