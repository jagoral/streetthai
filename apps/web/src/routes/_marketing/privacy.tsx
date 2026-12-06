import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "../../components/legal-page.tsx";
import { privacyPolicy } from "../../legal/privacy.ts";

export const Route = createFileRoute("/_marketing/privacy")({
  head: () => ({ meta: [{ title: `${privacyPolicy.title} · StreetThai` }] }),
  component: () => <LegalPage document={privacyPolicy} />,
});
