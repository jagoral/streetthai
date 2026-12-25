import { createFileRoute, redirect } from "@tanstack/react-router";

/** The address of the replies to a Build-up, which its page shows on the last step with the first reply large. */
export const Route = createFileRoute("/phrases/build/$id/replies")({
  loader: async ({ params, context }) => {
    const buildUp = await context.content.getBuildUp(params.id);
    if (buildUp?.card.replyVariants.length === 0) {
      throw redirect({ to: "/phrases/build/$id", params, replace: true });
    }
  },
});
