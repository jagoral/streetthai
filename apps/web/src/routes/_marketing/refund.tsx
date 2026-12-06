import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "../../components/legal-page.tsx";
import { refundPolicy } from "../../legal/refund.ts";

export const Route = createFileRoute("/_marketing/refund")({
  head: () => ({ meta: [{ title: `${refundPolicy.title} · StreetThai` }] }),
  component: () => <LegalPage document={refundPolicy} />,
});
