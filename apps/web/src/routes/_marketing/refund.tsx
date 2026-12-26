import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "../../components/legal-page.tsx";
import { refundPolicy } from "../../legal/refund.ts";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_marketing/refund")({
  head: () => pageTitle(refundPolicy.title),
  component: () => <LegalPage document={refundPolicy} />,
});
