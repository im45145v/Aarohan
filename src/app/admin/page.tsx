import type { Metadata } from "next";
import { StaffStub } from "@/components/StaffStub";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/** Central admin. Access: members of the Appwrite `admins` team (UI gate here, Appwrite permissions underneath). */
export default function AdminPage() {
  return (
    <StaffStub title="Admin" next="/admin">
      Registrations, fixtures and people management land here. Replace the placeholder POC and admin accounts
      with real people once they sign up.
    </StaffStub>
  );
}
