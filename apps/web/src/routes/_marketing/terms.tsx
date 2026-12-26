import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "../../components/legal-page.tsx";
import { legalTitles } from "../../legal/legal-document.ts";
import { termsOfService } from "../../legal/terms.ts";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_marketing/terms")({
  head: () => pageTitle(legalTitles.terms),
  component: () => <LegalPage document={termsOfService} />,
});
