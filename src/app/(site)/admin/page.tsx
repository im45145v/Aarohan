import type { Metadata } from "next";
import { AdminHome } from "./AdminHome";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/** Central admin. Access: members of the Appwrite `admins` team (UI gate here, Appwrite permissions underneath). */
export default function AdminPage() {
  return <AdminHome />;
}
