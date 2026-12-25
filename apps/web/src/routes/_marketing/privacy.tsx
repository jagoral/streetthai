import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "../../components/legal-page.tsx";
import { privacyPolicy } from "../../legal/privacy.ts";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_marketing/privacy")({
  head: () => pageTitle(privacyPolicy.title),
  component: () => <LegalPage document={privacyPolicy} />,
});
