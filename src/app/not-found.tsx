import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";

export default function NotFound() {
  return (
    <div>
      <PageTitle title="Out of bounds" intro="That page isn't on the field." />
      <Link href="/" className="btn-primary">
        Back to home
      </Link>
    </div>
  );
}
