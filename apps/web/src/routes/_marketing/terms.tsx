import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "../../components/legal-page.tsx";
import { termsOfService } from "../../legal/terms.ts";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_marketing/terms")({
  head: () => pageTitle(termsOfService.title),
  component: () => <LegalPage document={termsOfService} />,
});
