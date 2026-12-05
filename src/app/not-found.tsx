import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";

export default function NotFound() {
  return (
    <main id="main" className="page">
      <PageTitle title="Out of bounds" intro="That page isn't on the field." />
      <Link href="/" className="btn btn-primary">
        Back to home
      </Link>
    </main>
  );
}
