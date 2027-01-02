import { createFileRoute, redirect } from "@tanstack/react-router";
import { where } from "../features/three-places/where.ts";

/** The address of the replies of a phrase, which the page of the phrase shows with the first reply large. */
export const Route = createFileRoute("/_places/phrases/$id/replies")({
  loader: async ({ params, context }) => {
    const card = await context.content.getPhrase(params.id);
    if (card?.replyVariants.length === 0) {
      throw redirect({ to: where.phrase, params, search: true, replace: true });
    }
  },
});
