import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "../../components/legal-page.tsx";
import { legalTitles } from "../../legal/legal-document.ts";
import { refundPolicy } from "../../legal/refund.ts";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_marketing/refund")({
  head: () => pageTitle(legalTitles.refund),
  component: () => <LegalPage document={refundPolicy} />,
});
