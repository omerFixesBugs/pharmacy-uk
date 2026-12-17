import { notFound } from "next/navigation";

/** Unknown paths 404 inside the site's layout (header, footer), not the bare root 404. */
export default function UnknownPage() {
  notFound();
}
