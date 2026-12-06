import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "../../components/legal-page.tsx";
import { termsOfService } from "../../legal/terms.ts";

export const Route = createFileRoute("/_marketing/terms")({
  head: () => ({ meta: [{ title: `${termsOfService.title} · StreetThai` }] }),
  component: () => <LegalPage document={termsOfService} />,
});
