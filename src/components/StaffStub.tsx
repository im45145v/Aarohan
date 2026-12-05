import { PageTitle } from "./PageTitle";
import { RequireStaff } from "./RequireSession";
import { EmptyState } from "./ui";

/** Placeholder for staff screens that are not built yet. Signed-in POC/admin only. */
export function StaffStub({
  title,
  next,
  children,
}: {
  title: string;
  next: string;
  children: React.ReactNode;
}) {
  return (
    <RequireStaff next={next}>
      <PageTitle title={title} />
      <EmptyState title="Not built yet.">{children}</EmptyState>
    </RequireStaff>
  );
}
