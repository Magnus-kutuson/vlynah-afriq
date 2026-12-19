import { PageLoader } from "@/components/spinner";

// Shown straight away while moving to another page, until that page is ready.
// Pages that are already prerendered appear before this has a chance to show.
export default function Loading() {
  return <PageLoader />;
}
